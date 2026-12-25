begin;

create extension if not exists pg_cron with schema pg_catalog;

create table public.visit_events (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  environment   text not null
                check (environment in ('production', 'preview', 'development')),
  source        text not null
                check (source in ('request', 'pageview', 'event')),
  event_name    text
                check (event_name in ('page_leave', 'contact_click')),
  session_id    uuid,
  ip            inet,
  country       text check (char_length(country) <= 2),
  region        text check (char_length(region) <= 3),
  city          text check (char_length(city) <= 120),
  timezone      text check (char_length(timezone) <= 64),
  path          text not null check (char_length(path) between 1 and 512),
  referrer_host text check (char_length(referrer_host) <= 255),
  utm_source    text check (char_length(utm_source) <= 100),
  utm_medium    text check (char_length(utm_medium) <= 100),
  utm_campaign  text check (char_length(utm_campaign) <= 100),
  user_agent    text check (char_length(user_agent) <= 512),
  browser       text check (char_length(browser) <= 64),
  os            text check (char_length(os) <= 64),
  device_type   text check (char_length(device_type) <= 32),
  is_bot        boolean not null default false,
  language      text check (char_length(language) <= 64),
  screen_w      integer check (screen_w between 0 and 20000),
  screen_h      integer check (screen_h between 0 and 20000),
  viewport_w    integer check (viewport_w between 0 and 20000),
  viewport_h    integer check (viewport_h between 0 and 20000),
  duration_ms   integer check (duration_ms between 0 and 86400000),
  scroll_pct    smallint check (scroll_pct between 0 and 100),
  constraint visit_events_event_name_matches_source
    check ((source = 'event') = (event_name is not null))
);

create index visit_events_created_idx
  on public.visit_events (created_at desc);
create index visit_events_ip_idx
  on public.visit_events (ip, created_at desc) where ip is not null;
create index visit_events_session_idx
  on public.visit_events (session_id) where session_id is not null;

alter table public.visit_events enable row level security;

revoke all on public.visit_events
  from public, anon, authenticated, service_role;
grant insert on public.visit_events to service_role;
grant select on public.visit_events to authenticated;

create policy "Admins can read visits"
  on public.visit_events
  for select
  to authenticated
  using ((select public.is_admin()));

create view public.visit_ip_summary
with (security_invoker = true) as
select
  environment,
  ip,
  min(created_at) as first_seen,
  max(created_at) as last_seen,
  count(*) filter (where source = 'request')  as requests,
  count(*) filter (where source = 'pageview') as pageviews,
  count(distinct session_id) as sessions,
  (array_agg(country order by created_at desc))[1] as last_country,
  (array_agg(city order by created_at desc))[1] as last_city,
  bool_or(is_bot) as seen_as_bot
from public.visit_events
where ip is not null
group by environment, ip;

revoke all on public.visit_ip_summary
  from public, anon, authenticated, service_role;
grant select on public.visit_ip_summary to authenticated;

select cron.schedule(
  'visit-events-erase-ip',
  '15 2 * * *',
  $$update public.visit_events
    set ip = null
    where ip is not null
      and created_at < now() - interval '30 days'$$
);

select cron.schedule(
  'visit-events-delete-old',
  '30 2 * * *',
  $$delete from public.visit_events
    where created_at < now() - interval '90 days'$$
);

commit;