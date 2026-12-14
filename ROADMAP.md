# Roadmap

This is the agreed scope. **We only build what is on this list.** To add, drop or
change something, edit this file in the same PR and add a line to the
[change log](#change-log) with the date and the reason.

## Phase 1: Foundation
- [x] Monorepo: `apps/web` (Next.js + TS + Tailwind), `pipeline/` (Python), `supabase/` (SQL), `docs/`
- [x] Web skeleton: Easy/Advanced toggle with sample cards, macro panel placeholders, "not financial advice" disclaimer
- [x] Pipeline skeleton: Pydantic schemas for AI output, change detection, batching, with tests
- [x] Supabase schema: tickers, price_snapshots, ai_summaries, macro_indicators, econ_calendar, users, subscriptions (with row-level security)
- [x] CI on every PR: web lint/typecheck/build, pipeline ruff/mypy/pytest, migrations applied to Postgres
- [x] README, `docs/ARCHITECTURE.md`, this roadmap, `.env.example`
- [ ] **You:** turn on branch protection for `main` (require the CI checks to pass)
- [ ] **You:** connect the repo to Vercel for preview deploys (root directory `apps/web`)

## Phase 2: Pipeline
- [ ] GitHub Actions cron (every 30 min in market hours, hourly or less otherwise)
- [ ] Fetchers: yfinance (prices), Finnhub (news, calendar), FRED (macro), own Fear & Greed calc
- [ ] Change detection wired to real data (only re-analyze movers and new news)
- [ ] Queue: Upstash QStash, ~20 tickers per job, retries + dead-letter
- [ ] AI: Gemini Flash batched, Groq fallback; Pydantic validation + sanity rules
- [ ] Write Supabase (history) + Upstash Redis (latest); Sentry alerts
- [ ] **You:** create Supabase, Upstash, Google AI Studio, Groq, Finnhub, FRED accounts and add keys to GitHub Secrets

## Phase 3: Web UI
- [ ] Easy/Advanced views on real data, stock cards "why it moved", detail page with chart
- [ ] Side panel: Fear & Greed, macro, economic calendar
- [ ] Disclaimer page and Terms of Service

## Phase 4: Launch
- [ ] Domain, Vercel Pro
- [ ] Google AdSense
- [ ] Supabase Auth (sign-in)
- [ ] Stripe $5.99/month ad-free plan

## Phase 5: Mobile
- [ ] Expo app reading the same cache
- [ ] AdMob, in-app subscription
- [ ] App Store / Play Store submission

## Phase 6: Growth
- [ ] Automated YouTube Shorts generator (script → TTS → chart → FFmpeg → upload)
- [ ] Upgrade market data to FMP or Polygon for commercial use

## Change log
- 2026-12-14: Roadmap created (Phase 1 PR).
