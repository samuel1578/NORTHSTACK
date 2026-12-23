-- Tests for 20261223120000_admin_and_quote_requests.sql and 20261223150000_quote_spam_signals.sql.
-- Paste the whole file into the Supabase SQL editor and run it. Everything happens in a transaction
-- that is rolled back, so no rows, users or reference numbers are left behind.
--
-- Pass: the last result reads "ALL TESTS PASSED".  Fail: the run stops with "FAIL: …".
-- (Each check also raises a "PASS: …" notice; psql shows those, the SQL editor may not.)

begin;

-- ALTER SEQUENCE … RESTART is undone by the rollback, along with every number used after it.
-- Plain nextval() calls would not be, and would leave gaps in the real references.
do $$
declare
  next_number bigint;
begin
  select case when is_called then last_value + 1 else last_value end into next_number from public.quote_request_seq;
  execute format('alter sequence public.quote_request_seq restart with %s', next_number);
end
$$;

-- Fixtures: one admin, one plain user, one quote request.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'rls-test-admin@example.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'rls-test-user@example.invalid');
insert into public.admin_users (user_id, role) values ('00000000-0000-4000-8000-00000000000a', 'admin');
insert into public.quote_requests (id, services, name, whatsapp, reply_by)
values ('00000000-0000-4000-8000-0000000000c1', array['Website'], 'RLS Test', '+233200000000', 'WhatsApp');

-- ---------------------------------------------------------------------------
-- anon
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

do $$
begin
  begin
    insert into public.quote_requests (services, name, whatsapp, reply_by)
    values (array['Website'], 'Anon', '+233200000000', 'WhatsApp');
  exception
    when insufficient_privilege then
      raise notice 'PASS: anon cannot insert';
      return;
  end;
  raise exception 'FAIL: anon inserted a quote request';
end
$$;

do $$
declare
  n bigint;
begin
  begin
    select count(*) into n from public.quote_requests;
  exception
    when insufficient_privilege then
      raise notice 'PASS: anon select is denied';
      return;
  end;
  if n <> 0 then raise exception 'FAIL: anon can read % quote request(s)', n; end if;
  raise notice 'PASS: anon select returns 0 rows';
end
$$;

reset role;

-- ---------------------------------------------------------------------------
-- Signed in, not an admin
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-4000-8000-00000000000b"}';

do $$
declare
  n bigint;
begin
  if public.is_admin() then raise exception 'FAIL: is_admin() is true for a non-admin'; end if;

  select count(*) into n from public.quote_requests;
  if n <> 0 then raise exception 'FAIL: non-admin can read % quote request(s)', n; end if;
  raise notice 'PASS: non-admin select returns 0 rows';

  update public.quote_requests set status = 'won';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: non-admin updated % quote request(s)', n; end if;
  raise notice 'PASS: non-admin update changes 0 rows';

  select count(*) into n from public.admin_users;
  if n <> 0 then raise exception 'FAIL: non-admin can read % admin row(s)', n; end if;
  raise notice 'PASS: non-admin cannot list admins';
end
$$;

do $$
begin
  begin
    insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-00000000000b');
  exception
    when insufficient_privilege then
      raise notice 'PASS: non-admin cannot make themselves an admin';
      return;
  end;
  raise exception 'FAIL: non-admin inserted an admin row';
end
$$;

reset role;

-- ---------------------------------------------------------------------------
-- Signed in as an admin
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-4000-8000-00000000000a"}';

do $$
declare
  n bigint;
  row_after public.quote_requests;
begin
  if not public.is_admin() then raise exception 'FAIL: is_admin() is false for an admin'; end if;

  select count(*) into n from public.quote_requests where id = '00000000-0000-4000-8000-0000000000c1';
  if n <> 1 then raise exception 'FAIL: admin cannot read the quote request'; end if;
  raise notice 'PASS: admin can select';

  update public.quote_requests set status = 'in_review', admin_notes = 'Called back'
  where id = '00000000-0000-4000-8000-0000000000c1'
  returning * into row_after;
  if row_after.status is distinct from 'in_review' or row_after.admin_notes is distinct from 'Called back' then
    raise exception 'FAIL: admin update was not applied';
  end if;
  raise notice 'PASS: admin can update status and notes';
end
$$;

do $$
begin
  begin
    delete from public.quote_requests where id = '00000000-0000-4000-8000-0000000000c1';
  exception
    when insufficient_privilege then
      raise notice 'PASS: admin cannot delete (rows are archived)';
      return;
  end;
  raise exception 'FAIL: delete was allowed';
end
$$;

reset role;

-- ---------------------------------------------------------------------------
-- Defaults
-- ---------------------------------------------------------------------------
do $$
declare
  signals text[];
begin
  select spam_signals into signals from public.quote_requests where id = '00000000-0000-4000-8000-0000000000c1';
  if signals is distinct from '{}'::text[] then raise exception 'FAIL: spam_signals defaults to %', signals; end if;
  raise notice 'PASS: spam_signals defaults to {}';
end
$$;

-- ---------------------------------------------------------------------------
-- Check constraints
-- ---------------------------------------------------------------------------
do $$
declare
  test record;
begin
  for test in
    select * from (values
      ('bad WhatsApp number', array['Website'], '',                 '0244123456',    ''),
      ('empty services',      array[]::text[],  '',                 '+233200000000', ''),
      ('oversized about',     array['Website'], repeat('x', 1501),  '+233200000000', ''),
      ('invalid email',       array['Website'], '',                 '+233200000000', 'not-an-email')
    ) as t (label, services, about, whatsapp, email)
  loop
    begin
      insert into public.quote_requests (services, about, name, whatsapp, email, reply_by)
      values (test.services, test.about, 'Check Test', test.whatsapp, test.email, 'WhatsApp');
      raise exception 'FAIL: % was accepted', test.label;
    exception
      when check_violation then raise notice 'PASS: % is rejected', test.label;
    end;
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- References
-- ---------------------------------------------------------------------------
do $$
declare
  first_ref text;
  second_ref text;
begin
  insert into public.quote_requests (services, name, whatsapp, reply_by)
  values (array['Website'], 'Ref One', '+233200000000', 'WhatsApp') returning reference into first_ref;
  insert into public.quote_requests (services, name, whatsapp, reply_by)
  values (array['Website'], 'Ref Two', '+233200000000', 'WhatsApp') returning reference into second_ref;

  if first_ref !~ '^NS-Q-[0-9]{4,}$' then raise exception 'FAIL: unexpected reference format %', first_ref; end if;
  if substr(second_ref, 6)::bigint <> substr(first_ref, 6)::bigint + 1 then
    raise exception 'FAIL: references did not increment (% then %)', first_ref, second_ref;
  end if;
  raise notice 'PASS: references increment (% then %)', first_ref, second_ref;
end
$$;

-- Past four digits the number keeps growing instead of being cut short.
alter sequence public.quote_request_seq restart with 99990001;
do $$
declare
  long_ref text;
begin
  insert into public.quote_requests (services, name, whatsapp, reply_by)
  values (array['Website'], 'Ref Long', '+233200000000', 'WhatsApp') returning reference into long_ref;
  if long_ref <> 'NS-Q-99990001' then raise exception 'FAIL: long reference came out as %', long_ref; end if;
  raise notice 'PASS: references grow past four digits';
end
$$;

rollback;

select 'ALL TESTS PASSED' as result;
