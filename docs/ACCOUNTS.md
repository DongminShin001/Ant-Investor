# Accounts, diary and morning email: setup

Until step 1 is done the site says accounts aren't open yet, and the diary, rules, streak and
year card work on each device. Everything here is free at the start except the domain and the
postal address (checked 2026-12-29).

## 1. Database and keys (free)

1. Create a project at [supabase.com](https://supabase.com), region East US.
2. Apply `supabase/migrations/`: paste each file into the SQL Editor, in filename order, one time
   each. (`supabase db push` also works, but use one way only: it does not know about files that
   were pasted.)
3. Copy the project URL and the publishable key (`sb_publishable_...`) into Vercel as
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never the secret key.
   Choose Preview only until step 2 is done, or visitors get a sign-in form that cannot reach them.
4. Set `NEXT_PUBLIC_CONTACT_EMAIL` for the privacy page and the terms, then redeploy.

Supabase's own mail sender only reaches your team, 2 emails an hour. Real visitors can sign in
only after step 2.

## 2. Email for real people

1. Buy a domain and verify it at [resend.com](https://resend.com). Free: 100 emails a day,
   3,000 a month. $20 a month after that.
2. Supabase **Authentication > SMTP**: use Resend, so sign-in codes reach everyone.
3. **Authentication > Emails:** paste `supabase/templates/code.html` into both "Confirm sign up"
   and "Magic link or OTP". Without this, people get a link instead of the code. This must come
   after the SMTP step: free projects made since 2026-06-03 cannot edit these texts with
   Supabase's own sender ([changelog](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier)).
   The site accepts codes of 6 to 10 digits.
   Then turn off writing Auth audit logs to the database: they hold email addresses.
4. Get a postal address you are fine showing to everyone, such as a P.O. box. US law requires
   one in every marketing email, with fines up to $53,088 per email
   ([FTC guide](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business)).
5. GitHub **Settings > Secrets and variables > Actions**. Secrets: `SUPABASE_URL`,
   `SUPABASE_SECRET_KEY`, `RESEND_API_KEY`. Variables: `SITE_URL`, `MAIL_FROM`,
   `MAIL_POSTAL_ADDRESS`.
6. When real data is live, set the variable `MORNING_EMAIL` to `on`. The email repeats
   what the site publishes: news only while there is no price licence, and how much prices moved
   once there is one and the variable `SHOW_PRICES` is `on` (see "Data sources and licences" in `ARCHITECTURE.md`).

The email goes out on weekday mornings, once per market day per person. It sends nothing when
there is no fresh, published explanation. At more than 80 readers it stops at 80 and the job
fails, so you notice: that is the moment for Resend's paid plan (`MAIL_DAILY_LIMIT`).

## Terms of Service

`/terms` is a draft in English and Korean. It says so at the top, stays out of search engines, and
nobody is asked to agree to it yet. To put it in effect, after reading it (best with a lawyer):

1. Vercel: `TERMS_OWNER` (your legal or business name), `TERMS_STATE` (the state whose law applies)
   and `TERMS_EFFECTIVE` (first day, like `2027-01-31`), plus `NEXT_PUBLIC_CONTACT_EMAIL` from step 1.
2. Redeploy. The draft note goes away and the sign-in form asks people to agree.

Do this before real people sign up. The words are in `apps/web/src/i18n/dictionaries/terms.{en,ko}.ts`.

## What is stored, and who can read it

| Table | What | Who can read it |
|---|---|---|
| `diary_entries` | Notes, plans, moods, look-backs | The owner |
| `users` | Name, rules, stocks | The owner; friends get the name only |
| `activity_days` | Days someone visited | The owner and their friends |
| `friendships`, `invites` | Who is connected, invite code | The people in it; the owner |
| `email_subscriptions` | Morning email on or off, when they agreed | The owner |
| `email_sends` | Who got which day's email | The pipeline |

- The database enforces this, not the website. `supabase/ci/privacy_test.sql` tries to break it
  on every pull request.
- Whoever holds the Supabase dashboard login or secret key can read everything, so turn on
  two-step sign-in there. The privacy page says so in plain words.
- "Delete my account" removes every row above and the person's login history right away.
- Ending a friendship also changes your invite link, so the old one cannot be used to come back.
- Notes hold up to 5,000 characters, and lists show a short preview.
- A note is saved on the device first and synced after. If two devices change the same note,
  the newest change wins.
