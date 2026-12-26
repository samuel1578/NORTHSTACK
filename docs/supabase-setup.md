# Supabase setup: admin login, contact form, inquiries and visitors

Do these in order. Until they are done the public site works as before: the contact form cannot save, so it offers
WhatsApp, email and copy instead.

## 1. Apply the migrations

Supabase → SQL Editor → New query. Paste and run each file once, in this order. Running the first two
again is harmless; the third stops with "already exists" and changes nothing.

1. `supabase/migrations/20261223120000_admin_and_quote_requests.sql`
2. `supabase/migrations/20261223150000_quote_spam_signals.sql`
3. `supabase/migrations/20261225150000_visit_events.sql`

Apply all three before deploying: the contact form, the inbox and **Visitors** use every column. The third also turns on
`pg_cron` and schedules two daily clean-up jobs, which the `/privacy` page promises.

## 2. Turn off public sign-ups

Authentication → Sign In / Providers: turn off **Allow new users to sign up**. Keep the Email provider on.
(A stranger who did sign up would still see nothing: access needs a row in `admin_users`.)

## 3. Create your user

Authentication → Users → Add user → Create new user. Use `sagyenim12@gmail.com`, a strong password, and tick
**Auto Confirm User**.

## 4. Make that user an admin

Run this in the SQL Editor. It is also at the end of the first migration, commented out.

```sql
insert into public.admin_users (user_id, role)
select id, 'owner' from auth.users where email = 'sagyenim12@gmail.com'
on conflict do nothing;
```

Check it with `select * from public.admin_users;`. It must show one row.

## 5. Run the SQL tests

Paste all of `supabase/tests/quote_requests_rls.sql` into the SQL Editor and run it. The result must read
`ALL TESTS PASSED`. It is rolled back, so nothing is left behind, not even used-up reference numbers.

Then do the same with `supabase/tests/visit_events_rls.sql`.

## 6. Set the auth URLs

Authentication → URL Configuration:

- Site URL: `https://www.northstackgh.tech`
- Redirect URLs: `https://www.northstackgh.tech/**` and `http://localhost:3000/**`

## 7. Set the environment variables

In Vercel → Settings → Environment Variables, add every name from `.env.example` for Production, then redeploy
(`NEXT_PUBLIC_*` values are fixed at build time). For local work, put the same names in `.env.local`.

- `NEXT_PUBLIC_SITE_URL` should be `https://www.northstackgh.tech`. The contact form accepts posts from it with and without `www`.
- `SUPABASE_SECRET_KEY`, `BREVO_API_KEY` and `QUOTE_IP_SALT` are secrets. Mark them as sensitive.
- Preview deployments can save briefs from their own Vercel address if you also add the variables for Preview and keep
  **Automatically expose System Environment Variables** on. With the same Supabase project, those briefs land in the real inbox.

## 8. Authenticate the Brevo domain

Brevo → Senders, Domains & Dedicated IPs → Domains: add `northstackgh.tech` and create the DNS records it lists
(Brevo code, DKIM, DMARC). Then add `briefs@northstackgh.tech` as a sender. If Brevo restricts API keys to known IP
addresses, turn that off: Vercel has no fixed address.

## 9. Try it

1. Send a brief from `/contact`, taking longer than 3 seconds. You should see an `NS-Q-…` reference.
2. Sign in at `/admin/login` and open **Inquiries**. The brief is there in bold.
3. Open it. **Email delivery** shows what was sent, or the reason it failed.

4. Open a public page on the live site, then **Visitors** in the admin. Your visit is under Recent activity.

## Visitor logging

There is nothing to set: it uses the Supabase variables above and Vercel's own `VERCEL_ENV`.

- **Where it runs:** production and preview deployments. Local development logs nothing. `VERCEL_ENV` reaches the code only
  while **Automatically expose System Environment Variables** is on (Vercel → Settings → Environment Variables).
- **If a Supabase variable is missing or the database is down:** visits are skipped and pages work as usual. Failed saves show
  in the Vercel logs as `[visits] … failed` with an error code, never an address.
- **Clean-up:** IP addresses are erased after 30 days and records deleted after 90, by jobs that run daily at 02:15 and 02:30 UTC.
  Check them with `select jobname, schedule, active from cron.job;` and their runs with
  `select * from cron.job_run_details order by start_time desc limit 10;`.
- **To stop logging:** there is no switch. Remove the third matcher in `proxy.ts` and `<VisitBeacon />` in `app/layout.tsx`.

## Client proposals

Unlisted pages at `/proposals/<slug>`, with content in `lib/proposals.ts`.

1. Run `supabase/migrations/20261226120000_proposals.sql` in the SQL editor. It creates `proposal_submissions`,
   `proposal_files` and the private `proposal-files` bucket.
2. No new variables: the forms use the Supabase, Brevo, `QUOTE_NOTIFY_TO` and `QUOTE_IP_SALT` settings above.
3. Answers arrive by email. They are also in Table Editor → `proposal_submissions`, with files in Storage → `proposal-files`.

## Good to know

- **Dropped as spam:** a brief sent within 3 seconds, or with the hidden field filled in, is not saved. The sender sees the
  success message without a reference, and Vercel logs show `[quote] dropped as spam` with the reason.
- **Flagged, not dropped:** a brief whose form timer is missing or over 6 hours is saved. It shows "Spam signals" in the
  inbox, and `slow_or_missing_timer` in the `spam_signals` column.
- **Rate limit:** a connection with more than 3 saved briefs in 10 minutes, or more than 10 in a day, is refused.
- **Add another admin:** create the user (step 3), then run step 4 with their email and `'admin'`.
- **Remove an admin:** `delete from public.admin_users where user_id = '…';` takes effect on their next request.
