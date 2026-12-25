-- Tests for 20261225150000_visit_events.sql. Needs 20261223120000_admin_and_quote_requests.sql too.
-- Paste the whole file into the Supabase SQL editor and run it. Everything happens in a transaction
-- that is rolled back, so no rows or users are left behind. (Used-up id numbers are not given back.)
--
-- Pass: the last result reads "ALL TESTS PASSED".  Fail: the run stops with "FAIL: …".

begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'rls-test-admin@example.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'rls-test-user@example.invalid');
insert into public.admin_users (user_id, role) values ('00000000-0000-4000-8000-00000000000a', 'admin');

-- ---------------------------------------------------------------------------
-- service_role: insert only
-- ---------------------------------------------------------------------------
set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';

insert into public.visit_events (environment, source, path, ip) values ('preview', 'request', '/rls-test', '192.0.2.1');
insert into public.visit_events (environment, source, event_name, path, ip, duration_ms, scroll_pct)
values ('preview', 'event', 'page_leave', '/rls-test', '192.0.2.1', 1000, 50);

do $$
declare
  statement text;
begin
  foreach statement in array array[
    'select 1 from public.visit_events limit 1',
    'select 1 from public.visit_ip_summary limit 1',
    'insert into public.visit_events (environment, source, path) values (''preview'', ''request'', ''/x'') returning id',
    'update public.visit_events set path = ''/x''',
    'delete from public.visit_events',
    'truncate public.visit_events'
  ] loop
    begin
      execute statement;
    exception
      when insufficient_privilege then
        raise notice 'PASS: service_role is refused: %', statement;
        continue;
    end;
    raise exception 'FAIL: service_role was allowed: %', statement;
  end loop;
end
$$;

reset role;

-- ---------------------------------------------------------------------------
-- anon: nothing at all
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

do $$
declare
  statement text;
begin
  foreach statement in array array[
    'select 1 from public.visit_events limit 1',
    'select 1 from public.visit_ip_summary limit 1',
    'insert into public.visit_events (environment, source, path) values (''preview'', ''request'', ''/x'')',
    'update public.visit_events set path = ''/x''',
    'delete from public.visit_events',
    'truncate public.visit_events'
  ] loop
    begin
      execute statement;
    exception
      when insufficient_privilege then
        raise notice 'PASS: anon is refused: %', statement;
        continue;
    end;
    raise exception 'FAIL: anon was allowed: %', statement;
  end loop;
end
$$;

reset role;

-- ---------------------------------------------------------------------------
-- Signed in, not an admin: reads nothing
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-4000-8000-00000000000b"}';

do $$
declare
  n bigint;
begin
  select count(*) into n from public.visit_events;
  if n <> 0 then raise exception 'FAIL: non-admin can read % visit(s)', n; end if;
  select count(*) into n from public.visit_ip_summary;
  if n <> 0 then raise exception 'FAIL: non-admin can read % IP summary row(s)', n; end if;
  raise notice 'PASS: non-admin reads 0 rows';
end
$$;

-- ---------------------------------------------------------------------------
-- Signed in as an admin: reads, never writes
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-4000-8000-00000000000a"}';

do $$
declare
  n bigint;
  statement text;
begin
  select count(*) into n from public.visit_events where path = '/rls-test';
  if n <> 2 then raise exception 'FAIL: admin reads % of 2 visits', n; end if;
  select requests into n from public.visit_ip_summary where environment = 'preview' and ip = '192.0.2.1';
  if n is distinct from 1 then raise exception 'FAIL: IP summary counts % requests, expected 1', n; end if;
  raise notice 'PASS: admin can read visits and the IP summary';

  -- The grants are the same for every signed-in user, so this covers non-admins too.
  foreach statement in array array[
    'insert into public.visit_events (environment, source, path) values (''preview'', ''request'', ''/x'')',
    'update public.visit_events set path = ''/x''',
    'delete from public.visit_events',
    'truncate public.visit_events'
  ] loop
    begin
      execute statement;
    exception
      when insufficient_privilege then
        raise notice 'PASS: signed-in users are refused: %', statement;
        continue;
    end;
    raise exception 'FAIL: a signed-in user was allowed: %', statement;
  end loop;
end
$$;

reset role;

-- ---------------------------------------------------------------------------
-- Clean-up jobs: the privacy page promises these
-- ---------------------------------------------------------------------------
do $$
declare
  n bigint;
begin
  select count(*) into n from cron.job where jobname in ('visit-events-erase-ip', 'visit-events-delete-old') and active;
  if n <> 2 then raise exception 'FAIL: % of 2 clean-up jobs are active', n; end if;
  raise notice 'PASS: both clean-up jobs are scheduled';
end
$$;

rollback;

select 'ALL TESTS PASSED' as result;
