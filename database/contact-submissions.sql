-- Run once in the dedicated portfolio Supabase project's SQL Editor.
-- This script creates a server-only contact store and an atomic per-IP-hash rate limiter.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema public to service_role;

create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  order_id text not null unique,
  inquiry_type text not null check (inquiry_type in ('business', 'job')),
  name text not null,
  email text not null,
  phone text,
  company text,
  service text,
  role text,
  message text not null,
  budget text,
  timeline text,
  contact_preference text,
  ip_hash text not null,
  created_at timestamptz not null default now(),
  constraint contact_submissions_message_length check (char_length(message) between 10 and 4000)
);

create index if not exists contact_submissions_created_at_idx
  on public.contact_submissions (created_at desc);
create index if not exists contact_submissions_inquiry_type_created_at_idx
  on public.contact_submissions (inquiry_type, created_at desc);

alter table public.contact_submissions enable row level security;
revoke all on table public.contact_submissions from public, anon, authenticated;
grant insert, select on table public.contact_submissions to service_role;

create table if not exists private.contact_rate_limits (
  ip_hash text primary key,
  window_started_at timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now()
);

alter table private.contact_rate_limits enable row level security;
revoke all on table private.contact_rate_limits from public, anon, authenticated;
grant usage on schema private to service_role;
grant select, insert, update on table private.contact_rate_limits to service_role;

create or replace function public.submit_contact_submission(
  p_payload jsonb,
  p_ip_hash text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_count integer;
  v_id uuid;
  v_type text := coalesce(p_payload->>'inquiry_type', 'business');
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception using errcode = '22023', message = 'invalid_submission';
  end if;

  if p_ip_hash is null or p_ip_hash !~ '^[a-f0-9]{64}$' then
    raise exception using errcode = '22023', message = 'invalid_rate_limit_key';
  end if;

  if v_type not in ('business', 'job')
     or coalesce(trim(p_payload->>'name'), '') = ''
     or coalesce(trim(p_payload->>'email'), '') = ''
     or char_length(coalesce(p_payload->>'message', '')) < 10
     or char_length(coalesce(p_payload->>'message', '')) > 4000
     or (v_type = 'business' and coalesce(trim(p_payload->>'service'), '') = '')
     or (v_type = 'job' and coalesce(trim(p_payload->>'role'), '') = '') then
    raise exception using errcode = '22023', message = 'invalid_submission';
  end if;

  insert into private.contact_rate_limits as existing_limit
    (ip_hash, window_started_at, request_count, updated_at)
  values
    (p_ip_hash, v_now, 1, v_now)
  on conflict (ip_hash) do update
    set window_started_at = case
          when existing_limit.window_started_at <= v_now - interval '10 minutes' then v_now
          else existing_limit.window_started_at
        end,
        request_count = case
          when existing_limit.window_started_at <= v_now - interval '10 minutes' then 1
          else existing_limit.request_count + 1
        end,
        updated_at = v_now
  returning request_count into v_count;

  if v_count > 5 then
    raise sqlstate 'PGRST' using
      message = json_build_object('message', 'rate_limit_exceeded')::text,
      detail = json_build_object('status', 429)::text;
  end if;

  insert into public.contact_submissions (
    order_id, inquiry_type, name, email, phone, company, service, role,
    message, budget, timeline, contact_preference, ip_hash, created_at
  ) values (
    p_payload->>'order_id',
    v_type,
    trim(p_payload->>'name'),
    lower(trim(p_payload->>'email')),
    nullif(trim(p_payload->>'phone'), ''),
    nullif(trim(p_payload->>'company'), ''),
    nullif(trim(p_payload->>'service'), ''),
    nullif(trim(p_payload->>'role'), ''),
    trim(p_payload->>'message'),
    nullif(trim(p_payload->>'budget'), ''),
    nullif(trim(p_payload->>'timeline'), ''),
    nullif(trim(p_payload->>'contact_preference'), ''),
    p_ip_hash,
    v_now
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.submit_contact_submission(jsonb, text) from public, anon, authenticated;
grant execute on function public.submit_contact_submission(jsonb, text) to service_role;

comment on table public.contact_submissions is
  'Private business and job enquiries. Server-only insert via submit_contact_submission; define and review a retention period before production use.';
comment on table private.contact_rate_limits is
  'Stores only HMACed client IP identifiers and a 10-minute request counter; raw IP addresses are not stored.';
