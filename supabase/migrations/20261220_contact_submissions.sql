create extension if not exists pgcrypto;

create table if not exists public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  submission_ref text not null unique,
  inquiry_type text not null check (inquiry_type in ('business', 'job')),
  name text not null check (char_length(trim(name)) between 2 and 100),
  email text not null check (char_length(email) <= 160),
  phone text check (phone is null or phone ~ '^(\\+255|0)[67][0-9]{8}$'),
  company text check (company is null or char_length(company) <= 120),
  service text not null check (char_length(service) between 2 and 100),
  role text check (role is null or char_length(role) <= 100),
  job_type text check (job_type is null or char_length(job_type) <= 40),
  portfolio_url text check (portfolio_url is null or (portfolio_url like 'https://%' and char_length(portfolio_url) <= 2048)),
  budget text check (budget is null or char_length(budget) <= 100),
  message text not null check (char_length(trim(message)) between 10 and 4000),
  status text not null default 'new' check (status in ('new', 'reviewed', 'responded', 'archived')),
  submitted_at timestamptz not null default now()
);

create index if not exists contact_submissions_submitted_at_idx
  on public.contact_submissions (submitted_at desc);

create index if not exists contact_submissions_status_submitted_at_idx
  on public.contact_submissions (status, submitted_at desc);

alter table public.contact_submissions enable row level security;

-- Public visitors never receive direct table access. The serverless route uses
-- SUPABASE_SERVICE_ROLE_KEY server-side and never exposes it to browser code.
revoke all on table public.contact_submissions from anon, authenticated;
grant all on table public.contact_submissions to service_role;
