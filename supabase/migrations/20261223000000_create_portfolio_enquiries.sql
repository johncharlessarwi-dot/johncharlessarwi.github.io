create table if not exists public.portfolio_enquiries (
  id uuid primary key default gen_random_uuid(),
  order_id text not null unique
    check (order_id ~ '^JOS-[0-9]{8}-[A-F0-9]{8}$'),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 160),
  phone text,
  service text not null check (char_length(service) between 1 and 100),
  message text not null check (char_length(message) between 10 and 4000),
  notification_status text not null default 'pending'
    check (notification_status in ('pending', 'sent')),
  submitted_at timestamptz not null default now()
);

create index if not exists portfolio_enquiries_submitted_at_idx
  on public.portfolio_enquiries (submitted_at desc);

alter table public.portfolio_enquiries enable row level security;
revoke all on table public.portfolio_enquiries from public, anon, authenticated;
grant insert, update on table public.portfolio_enquiries to service_role;

create table if not exists public.portfolio_enquiry_rate_limits (
  fingerprint_hash text primary key
    check (fingerprint_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now()
);

create index if not exists portfolio_enquiry_rate_limits_updated_at_idx
  on public.portfolio_enquiry_rate_limits (updated_at);

alter table public.portfolio_enquiry_rate_limits enable row level security;
revoke all on table public.portfolio_enquiry_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table public.portfolio_enquiry_rate_limits to service_role;

create or replace function public.consume_portfolio_enquiry_rate_limit(
  p_fingerprint_hash text,
  p_limit integer default 3,
  p_window_seconds integer default 600
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_fingerprint_hash !~ '^[0-9a-f]{64}$'
     or p_limit < 1
     or p_window_seconds < 1 then
    return false;
  end if;

  insert into public.portfolio_enquiry_rate_limits as current_limit (
    fingerprint_hash, window_started_at, request_count, updated_at
  )
  values (p_fingerprint_hash, now(), 1, now())
  on conflict (fingerprint_hash) do update
    set window_started_at = case
          when current_limit.window_started_at <= now() - make_interval(secs => p_window_seconds)
          then now()
          else current_limit.window_started_at
        end,
        request_count = case
          when current_limit.window_started_at <= now() - make_interval(secs => p_window_seconds)
          then 1
          else current_limit.request_count + 1
        end,
        updated_at = now()
  returning request_count into v_count;

  delete from public.portfolio_enquiry_rate_limits
    where updated_at < now() - interval '1 day';

  return v_count <= p_limit;
end;
$$;

revoke all on function public.consume_portfolio_enquiry_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_portfolio_enquiry_rate_limit(text, integer, integer)
  to service_role;
