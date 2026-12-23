-- Phase 1: admin allow-list, quote requests (contact form) and their row-level security.
-- Apply by hand in the Supabase SQL editor. Safe to run again: existing objects are kept or replaced.

-- ---------------------------------------------------------------------------
-- 1. Admin allow-list
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'admin' check (role in ('owner', 'admin')),
  created_at timestamptz not null default now()
);

-- True when the signed-in user is an admin. Security definer, so policies can call it without
-- needing (or recursing into) the policies on admin_users.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

-- Supabase's default privileges can grant execute to anon directly, so revoke from it by name too.
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Quote requests
-- ---------------------------------------------------------------------------
do $$
begin
  create type public.quote_status as enum ('new', 'in_review', 'quoted', 'won', 'lost', 'spam', 'archived');
exception
  when duplicate_object then null;
end
$$;

create sequence if not exists public.quote_request_seq;

create table if not exists public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  -- NS-Q-0001, NS-Q-0002 … NS-Q-9999, NS-Q-10000. to_char pads to four digits and then grows;
  -- lpad(…, 4) would cut 10000 down to "1000" and break the unique constraint.
  reference text not null unique
    default ('NS-Q-' || to_char(nextval('public.quote_request_seq'), 'FM999999999999990000')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status public.quote_status not null default 'new',

  -- The brief
  services text[] not null check (cardinality(services) between 1 and 8),
  features text[] not null default '{}' check (cardinality(features) <= 8),
  budget text not null default '' check (char_length(budget) <= 120),
  timeline text not null default '' check (char_length(timeline) <= 40),
  about text not null default '' check (char_length(about) <= 1500),
  reference_links text not null default '' check (char_length(reference_links) <= 500),

  -- The client
  name text not null check (char_length(name) between 1 and 120),
  business text not null default '' check (char_length(business) <= 160),
  whatsapp text not null check (whatsapp ~ '^\+233[0-9]{9}$'),
  email text not null default '' check (email = '' or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  reply_by text not null check (reply_by in ('WhatsApp', 'Email', 'Phone call')),

  -- Request details. The IP address is only ever stored as a salted hash.
  source_path text not null default '/contact',
  ip_hash text,
  user_agent text check (char_length(user_agent) <= 300),

  -- Admin side
  admin_notes text not null default '' check (char_length(admin_notes) <= 5000),
  seen_at timestamptz,
  notified_at timestamptz,
  confirmation_sent_at timestamptz,
  email_error text
);

create index if not exists quote_requests_status_created_idx on public.quote_requests (status, created_at desc);
create index if not exists quote_requests_ip_created_idx on public.quote_requests (ip_hash, created_at desc);

-- ---------------------------------------------------------------------------
-- 3. updated_at
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

drop trigger if exists quote_requests_set_updated_at on public.quote_requests;
create trigger quote_requests_set_updated_at
  before update on public.quote_requests
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Row-level security
-- ---------------------------------------------------------------------------
alter table public.admin_users enable row level security;
alter table public.quote_requests enable row level security;

-- quote_requests: admins read and update. There is deliberately no insert or delete policy:
-- inserts come from the server with the secret key, and rows are archived, never deleted.
drop policy if exists "Admins can read quote requests" on public.quote_requests;
create policy "Admins can read quote requests"
  on public.quote_requests for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admins can update quote requests" on public.quote_requests;
create policy "Admins can update quote requests"
  on public.quote_requests for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- admin_users: you can see your own row. Admins are managed by SQL only.
drop policy if exists "Users can read their own admin row" on public.admin_users;
create policy "Users can read their own admin row"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 5. Grants
-- ---------------------------------------------------------------------------
-- Clear every default grant first (including TRUNCATE, which row-level security does not cover).
revoke all on table public.quote_requests, public.admin_users from public, anon, authenticated;
revoke all on sequence public.quote_request_seq from public, anon, authenticated;

grant select, update on table public.quote_requests to authenticated;
grant select on table public.admin_users to authenticated;

-- The server's secret key acts as service_role. Granted explicitly, because projects can be set up
-- without automatic grants on new tables.
grant select, insert, update on table public.quote_requests to service_role;
grant usage, select on sequence public.quote_request_seq to service_role;

-- ---------------------------------------------------------------------------
-- 6. Bootstrap: run by hand, once, after creating your user in Authentication → Users
-- ---------------------------------------------------------------------------
-- insert into public.admin_users (user_id, role)
-- select id, 'owner' from auth.users where email = 'sagyenim12@gmail.com'
-- on conflict do nothing;
