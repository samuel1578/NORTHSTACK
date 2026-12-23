# Supabase setup: admin login, contact form and inquiries

Do these in order. Until they are done the public site works as before: the contact form cannot save, so it offers
WhatsApp, email and copy instead.

## 1. Apply the migration

Supabase → SQL Editor → New query. Paste all of
`supabase/migrations/20261223120000_admin_and_quote_requests.sql` and run it. Running it twice is harmless.

## 2. Turn off public sign-ups

Authentication → Sign In / Providers: turn off **Allow new users to sign up**. Keep the Email provider on.
(A stranger who did sign up would still see nothing: access needs a row in `admin_users`.)

## 3. Create your user

Authentication → Users → Add user → Create new user. Use `sagyenim12@gmail.com`, a strong password, and tick
**Auto Confirm User**.

## 4. Make that user an admin

Run this in the SQL Editor. It is also at the end of the migration, commented out.

```sql
insert into public.admin_users (user_id, role)
select id, 'owner' from auth.users where email = 'sagyenim12@gmail.com'
on conflict do nothing;
```

Check it with `select * from public.admin_users;`. It must show one row.

## 5. Run the SQL tests

Paste all of `supabase/tests/quote_requests_rls.sql` into the SQL Editor and run it. The result must read
`ALL TESTS PASSED`. It is rolled back, so nothing is left behind, not even used-up reference numbers.

## 6. Set the auth URLs

Authentication → URL Configuration:

- Site URL: `https://www.northstackgh.tech`
- Redirect URLs: `https://www.northstackgh.tech/**` and `http://localhost:3000/**`

## 7. Set the environment variables

In Vercel → Settings → Environment Variables, add every name from `.env.example` for Production, then redeploy
(`NEXT_PUBLIC_*` values are fixed at build time). For local work, put the same names in `.env.local`.

- `NEXT_PUBLIC_SITE_URL` must be `https://www.northstackgh.tech`, with `www`. With the apex domain, every brief is refused.
- `SUPABASE_SECRET_KEY`, `BREVO_API_KEY` and `QUOTE_IP_SALT` are secrets. Mark them as sensitive.
- Preview deployments have their own address, so their contact form is refused and shows the WhatsApp/email handoff.

## 8. Authenticate the Brevo domain

Brevo → Senders, Domains & Dedicated IPs → Domains: add `northstackgh.tech` and create the DNS records it lists
(Brevo code, DKIM, DMARC). Then add `briefs@northstackgh.tech` as a sender. If Brevo restricts API keys to known IP
addresses, turn that off: Vercel has no fixed address.

## 9. Try it

1. Send a brief from `/contact`, taking longer than 3 seconds. You should see an `NS-Q-…` reference.
2. Sign in at `/admin/login` and open **Inquiries**. The brief is there in bold.
3. Open it. **Email delivery** shows what was sent, or the reason it failed.

## Good to know

- **`NS-Q-0000` is never a real brief.** It is shown to submissions dropped as spam: the hidden field was filled in, the
  form was sent within 3 seconds, or the sender's clock is wrong by hours. If a client quotes it, ask them to send the brief again on WhatsApp.
  Vercel logs show `[quote] dropped as spam` with the reason.
- **Rate limit:** a connection with more than 3 saved briefs in 10 minutes, or more than 10 in a day, is refused.
- **Add another admin:** create the user (step 3), then run step 4 with their email and `'admin'`.
- **Remove an admin:** `delete from public.admin_users where user_id = '…';` takes effect on their next request.
