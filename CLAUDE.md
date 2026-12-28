# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Ant Investor explains in plain words why a stock went up or down today (Easy = one sentence, Advanced = paragraph + drivers), plus a macro panel (Ant Mood Meter, indicators, econ calendar). Full design: `docs/ARCHITECTURE.md`.

**Market:** a US service. English is the default and source language with Korean alongside; dollars, US indices and US conventions in both.

## Scope rule

`ROADMAP.md` is the agreed scope: **only build what is on it.** Any change to scope must edit `ROADMAP.md` in the same PR and add a dated line to its change log with the reason. Check which phase an item belongs to before starting work (Phase 1 is done; Phase 2 pipeline is next).

## Commands

Web (`apps/web`, Node 22):

```bash
cd apps/web
npm install
npm run dev          # http://localhost:3000
npm run lint
npm run typecheck    # next typegen && tsc --noEmit
npm test             # node --test, files named *.test.mjs next to the code
npm run build
```

Pipeline (`pipeline`, Python 3.12+):

```bash
cd pipeline
python -m venv .venv && source .venv/bin/activate
pip install -e '.[dev]'
ruff format --check . && ruff check . && mypy ant_pipeline tests && pytest
pytest tests/test_change_detection.py::test_name   # single test
```

mypy runs in `strict` mode with the pydantic plugin; ruff line length is 100. CI (`.github/workflows/ci.yml`) also runs `ruff format --check`, so format before committing.

Database: migrations in `supabase/migrations/*.sql` are applied in filename order (`supabase db push`). CI applies `supabase/ci/auth_stub.sql` first (stubs Supabase's `auth` schema) and then every migration to plain Postgres 16 — new migrations must work there too.

## Architecture

Core rule: **users never trigger AI or data-provider calls.** A scheduled GitHub Actions cron does all fetching and AI summarization and saves results; every visitor reads the same cached snapshot. Don't add code paths where a page request calls an LLM, a market-data API, or writes to the DB.

Pipeline flow: fetch (yfinance, Finnhub, FRED, own "Ant Mood Meter" score — never call it "Fear & Greed", that's CNN's brand) → `change_detection.needs_refresh` (re-analyze only on ≥2% move, ≥2x volume, new news, or >24h stale; otherwise reuse last summary) → `batching.chunk` into ~20 tickers, processed inside the cron job with retries (no queue service) → one Gemini Flash call per batch with the fetched headlines in the prompt, Groq fallback → validate against `schemas.py`, including grounding (every driver cites a fetched headline; no matching news means "no clear news", not a guess) → write Supabase Postgres (history + latest). Failed batches are logged/alerted and keep the last good summary. Redis/QStash were deliberately dropped (see the ROADMAP change log); don't reintroduce them outside Phase 6.

yfinance is prototype-only (its terms forbid commercial use); it must be replaced by FMP/Polygon before ads launch in Phase 4, so keep fetchers behind a small interface.

Web: Next.js on Vercel reads from Supabase into cached pages that refresh every few minutes, so the DB is hit once per refresh, not per visitor. Every card shows "updated X min ago". Easy/Advanced toggle is client-side only (both versions come from the same AI call). Currently all pages use seeded, deterministic sample data from `src/lib/sample-data.ts` and a site-wide "sample data" banner; keep the banner until real data is wired.

Web structure:
- **i18n:** every route lives under `app/[lang]/` (that folder holds the root layout). `src/proxy.ts` redirects un-prefixed URLs using the `ant-lang` cookie, then `Accept-Language`. UI strings live in `src/i18n/dictionaries/{en,ko}.ts` (zh/hi were removed until a native speaker can review them); `en.ts` is the source and its `Dictionary` type forces the others to have the same keys. Server components get strings via `getI18n()` (uses `next/root-params`); client components receive only the strings they need as props. Format numbers and dates with `src/lib/format.ts` (Intl, locale-aware). Never translate at runtime.
- **Themes:** CSS variables in `src/app/globals.css`, switched by `data-theme` (no attribute = follow the device's light/dark; `light` / `dark` / `warm` override) and `data-updown` on `<html>`. Up/down colors follow the US convention in every language (green up, red down); Settings can flip them to red up, blue down. Warnings use the `alert` colors, never up/down. `ThemeScript` applies saved choices before paint. The canvas chart (TradingView Lightweight Charts, attribution required) reads the same variables via `src/lib/chart-colors.ts` and rebuilds on change. Use the Tailwind tokens (`text-up`, `bg-panel`, ...), never hard-coded colors.
- **Icons:** lucide-react only; no emoji in the UI. Shared badges (weather, move kind, value) live in `src/components/Badges.tsx`.
- **My index:** the user's own equal-weight basket, stored in localStorage (`src/lib/my-index.ts`, free limit 5) until sign-in; return and DCA math in `src/lib/index-math.ts`.
- **Play:** quiz scoring is pure code in `src/lib/play.ts`, words in `dict.play`, last answers in localStorage (`src/lib/play-store.ts`). For fun only: describe habits, never suggest what to buy, and don't call the type test "MBTI" as a product name (trademark).
- **Today's why?** (`/play/why`, `/play/why/[n]`): one real past price move a day. Questions are in `src/content/why-quiz.json`, rules in `src/lib/why.ts` (no imports, so Node tests and `shorts/` load it directly). Real events only: every question needs a news source you have read that states the closing move and the reason, and wrong answers must be false but harmless. The day changes at midnight New York time; only the asked question is sent to the browser. The list starts over after the last question, so only add at the end. English and Korean sit side by side in that one file and `npm test` fails if either is missing; it is fixed content, the same with sample or live data. Shared text shows squares, never the answer.
- **Ant match** (`/play/match/[code]?ant=`): the friend's result travels in the link; nothing is stored on a server.
- **Shorts:** `shorts/make-short.mjs` turns a question into a 30-second MP4 plus a title and description (needs `npm ci` in `apps/web` for the fonts, Playwright and ffmpeg; `--check` only tests that the words fit). All its words are in `shorts/text.json`. `shorts/cards.mjs` draws the link pictures in `apps/web/public/share`. The "Make a short" workflow runs it by hand on GitHub; nothing is uploaded to YouTube.
- **Analysis:** `src/lib/analysis.ts` holds the rule-based "big picture" (trend-as-weather), "move check-up", value check and company health logic. It is meant to move into the Python pipeline in Phase 2; keep it pure and descriptive (no buy/sell wording).
- **Layout:** mobile-first with a bottom tab bar below `md` (mirrors the planned Expo app), top nav above.

Cross-boundary contract: `StockSummary` in `pipeline/ant_pipeline/schemas.py` mirrors `apps/web/src/lib/types.ts` — **keep them in sync** when changing either (web uses camelCase and adds price/name/updatedAt fields). Pydantic models are strict (`extra="forbid"`); AI output that fails validation must be retried, then logged and alerted, never saved.

Security model: pipeline writes with the Supabase `service_role` key (server only); web uses the `anon` key with RLS (market tables read-only, user tables owner-only). Env var list is in `.env.example`.

## Next.js version

`apps/web` uses Next.js 16 / React 19 / Tailwind 4, which has breaking changes from older versions. Per `apps/web/AGENTS.md`, read the relevant guide in `apps/web/node_modules/next/dist/docs/` before writing Next.js code and heed deprecation notices. `next dev` rewrites `AGENTS.md`; committing that change keeps the tree clean.
