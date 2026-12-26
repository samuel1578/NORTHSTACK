-- Client proposal pages: submitted answers, their files and a private storage bucket.
-- Apply by hand in the Supabase SQL editor. Safe to run again.
--
-- The browser never talks to these tables. The server writes with the secret key after it has checked the
-- answers and the rate limit, so anon and authenticated get no access at all. An anon insert policy would let
-- anyone with the public key skip those checks.
begin;

create sequence if not exists public.proposal_submission_seq;

create table if not exists public.proposal_submissions (
  id uuid primary key default gen_random_uuid(),
  -- NS-2026-0001. to_char pads to four digits and then grows.
  reference text not null unique
    default ('NS-' || to_char(now(), 'YYYY') || '-' || to_char(nextval('public.proposal_submission_seq'), 'FM999999999999990000')),
  created_at timestamptz not null default now(),
  proposal_slug text not null check (char_length(proposal_slug) between 1 and 120),
  project_type text not null check (project_type in ('crypto_academic', 'legal_site')),
  answers jsonb not null check (jsonb_typeof(answers) = 'object'),
  -- The IP address is only ever stored as a salted hash.
  ip_hash text,
  user_agent text check (char_length(user_agent) <= 300),
  notified_at timestamptz,
  email_error text
);

create index if not exists proposal_submissions_ip_created_idx on public.proposal_submissions (ip_hash, created_at desc);

create table if not exists public.proposal_files (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.proposal_submissions (id) on delete cascade,
  created_at timestamptz not null default now(),
  field text not null check (char_length(field) <= 40),
  path text not null unique,
  name text not null check (char_length(name) <= 255),
  mime text not null,
  size integer not null check (size between 1 and 10485760),
  -- Set once the server has checked the uploaded file. Null: announced, but never arrived.
  stored_at timestamptz
);

create index if not exists proposal_files_submission_idx on public.proposal_files (submission_id);

alter table public.proposal_submissions enable row level security;
alter table public.proposal_files enable row level security;

revoke all on table public.proposal_submissions, public.proposal_files from public, anon, authenticated;
revoke all on sequence public.proposal_submission_seq from public, anon, authenticated;

grant select, insert, update on table public.proposal_submissions to service_role;
grant select, insert, update, delete on table public.proposal_files to service_role;
grant usage, select on sequence public.proposal_submission_seq to service_role;

-- Private bucket. Storage itself refuses larger files and other types. Uploads use signed addresses from the server.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'proposal-files', 'proposal-files', false, 10485760,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/png', 'image/jpeg', 'image/webp'
  ]
)
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

commit;
