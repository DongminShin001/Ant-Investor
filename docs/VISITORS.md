# Do visitors come back? Do pages break?

We count both ourselves, for free, in our own database. Only totals are saved: no ids, no
addresses, no list of who read what. The privacy page (`/privacy`) promises this, so change it
too if this changes.

Why not Vercel Web Analytics: its free plan forgets every visitor after 24 hours
([privacy docs](https://vercel.com/docs/analytics/privacy-policy)), so it cannot show who came
back. It also keeps only one month and pauses after 50,000 events.

## Where to look

Supabase, **Table Editor**, then one of these views:

| View | What it shows |
|---|---|
| `visitors_by_week` | **The one that matters.** Per week of first visit: new people, how many came back on another day, and the percent back the next week and after 4 weeks (empty until those weeks are over) |
| `visitors_by_day` | Visitors, new people and returning people per day (New York days) |
| `crashes_30_days` | Errors in readers' browsers: how often, which pages, which browsers |

A "person" is a browser: someone with a phone and a laptop counts as two, and clearing cookies
makes them new again. Browsers that send "do not track" or Global Privacy Control are not counted.
With few visitors, percents jump around; wait for about 100 new people before trusting them.

## How it works

- **Visits:** the cookie `ant-visit` holds three things: week of the first visit, last day, came
  back or not. Once a day the browser calls `POST /api/visit`; `lib/visits.ts` decides what to
  count and the database function `count_visit` adds one to a total. Every other page view that
  day sends nothing.
- **Crashes:** `src/instrumentation-client.ts` catches errors nobody handled, and the error page
  reports what it shows. `lib/crash.ts` cuts out quoted text, links, emails and long numbers
  before anything is sent. Same crash, same day: one row with a count. At most 300 different rows
  a day, deleted after about 90 days. Errors from add-ons and lost internet are skipped.
- **Not covered:** errors on our server (see Vercel, Logs) and browsers too old to run the site's
  code at all.

## Turning it on

It counts only on the real site (`VERCEL_ENV` is `production`) and only when `SUPABASE_URL` and
`SUPABASE_PUBLISHABLE_KEY` exist there. Both can be set while `DATA_MODE` is still `sample`.
The tables come from `supabase/migrations/20261230000000_visitors_crashes.sql`, which is safe to
run twice.
