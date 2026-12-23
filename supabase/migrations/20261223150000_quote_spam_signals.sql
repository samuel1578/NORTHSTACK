-- Reasons a saved brief looked suspicious, for example {slow_or_missing_timer}. Empty for normal briefs.
-- Apply by hand after 20261223120000_admin_and_quote_requests.sql and before deploying the code that
-- writes this column. Safe to run again. The table's existing policies and grants cover it.
alter table public.quote_requests
  add column if not exists spam_signals text[] not null default '{}';
