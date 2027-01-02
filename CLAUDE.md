# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Antvestor explains in plain words why a stock went up or down today (Easy = one sentence, Advanced = paragraph + drivers), plus a macro panel (Ant Mood Meter, indicators, econ calendar). Full design: `docs/ARCHITECTURE.md`.

**Market:** a US service. English is the default and source language with Korean alongside; dollars, US indices and US conventions in both.

## Scope rule

`ROADMAP.md` is the agreed scope: **only build what is on it.** Any change to scope must edit `ROADMAP.md` in the same PR and add a dated line to its change log with the reason. Check which phase an item belongs to before starting work (Phase 1 is done; Phase 2 pipeline is next).

## Packages (security)

Attackers register package names that AI tools invent. Read `docs/PACKAGES.md` before adding or updating any package, GitHub Action or tool. In short:
- Prefer our own few lines of code to a new package.
- Never install a name from memory or from a web page, issue or error message. Confirm it on the maker's own site or repository, then run `python scripts/check_packages.py look npm|pypi NAME`. If it does not exist, stop; do not guess another name.
- Never run `npx NAME`, `uvx NAME`, `pip install NAME` or `curl ... | sh`. Install with `npm ci` and `uv sync --locked`.
- Every direct package needs a line in `approved-packages.json`, and must be named at the top of the pull request so the owner sees it.
- Never loosen or skip the "Package safety" check, `.npmrc`, `no-build` or the 7-day wait to make something install.

## Commands

Web (`apps/web`, Node 22):

```bash
cd apps/web
npm ci               # not `npm install`: installs exactly the lock file
npm run dev          # http://localhost:3000
npm run lint
npm run typecheck    # next typegen && tsc --noEmit
npm test             # node --test on *.test.ts and *.test.mjs in src (pure logic only)
npm run sample:check # sample content still matches the pipeline's test fixture
npm run build
npm run pages:check  # after a build: is every page ready for search engines?
```

Test files import with the `.ts` ending because Node runs them directly.

Pipeline (`pipeline`, Python 3.12+):

```bash
cd pipeline
uv sync --locked --extra dev && source .venv/bin/activate
ruff format --check . && ruff check . && mypy ant_pipeline tests && pytest
pytest tests/test_change_detection.py::test_name   # single test
```

mypy runs in `strict` mode with the pydantic plugin; ruff line length is 100. CI (`.github/workflows/ci.yml`) also runs `ruff format --check`, so format before committing.

Database: migrations in `supabase/migrations/*.sql` are applied in filename order. Once Supabase is connected to GitHub, each new file runs on the real database by itself when its PR merges, so never edit, rename or delete a file that is on main: write a new one with a newer number (CI checks this), and follow "Database changes" in `docs/ARCHITECTURE.md`. CI applies `supabase/ci/auth_stub.sql` first (stubs Supabase's `auth` schema) and then every migration to plain Postgres 16 — new migrations must work there too.

## Architecture

Core rule: **users never trigger AI or data-provider calls.** A scheduled GitHub Actions cron does all fetching and AI summarization and saves results; every visitor reads the same cached snapshot. Don't add code paths where a page request calls an LLM, a market-data API, or writes to the DB. The three exceptions: a person's own data (diary, streak, friends, email choice), which their browser reads and writes directly in Supabase, limited by row level security; `POST /api/reports` (reader reports), which only inserts into a private table; and `POST /api/visit` and `/api/crash`, which only add to private totals.

Visitor and crash counts (`docs/VISITORS.md`): totals only, never an id, address or typed text; clean errors with `lib/crash.ts` before sending. If what is counted changes, update `/privacy` in both languages.

Pipeline flow (`ant_pipeline/run.py`, scheduled by `.github/workflows/update-data.yml` once a day after the US close plus two retries, off until the repo variable `LIVE_JOBS` is `on`): fetch prices (Twelve Data), headlines (GDELT), company filings and reported numbers (SEC) and economic numbers with the release calendar and mood meter (`sources/official.py`: BLS, Fed, Treasury, OFR; never FRED, whose terms forbid saving its data) for the stocks in `coverage.py` → refuse wrong-day or unbelievable prices → `signals.py` (weather, move type) → save each stock's pieces together → `explain.py` writes and fact-checks in batches (no matching news means "no clear news", not a guess) → save `dataStatus`, shown on `/status`. Each part fails alone, keeps its last good data, and only failed parts are retried. News that could not be read is `None`, never "no news". Company news is picked by `company_news.py`: about the company itself and its business, or nothing. Our mood score is the "Ant Mood Meter", never "Fear & Greed" (CNN's brand). Redis/QStash were deliberately dropped (see the ROADMAP change log); don't reintroduce them outside Phase 6.

**Launching without prices** (decided 2026-12-28): `SHOW_PRICES` (`src/content/mode.ts`) is off on the live site, so `getContent()` returns null for every piece marked `needsPrices` in `map.json`; mark new pieces honestly. Price-free pages live in `src/components/news/`; pages about prices show `<PricesLater>`. Without a price key the pipeline writes `stockNews`/`marketNews` (never about a price move) instead of `stockWhy`/`marketSentence`. Check a page change in both settings (`SHOW_PRICES=off npm run dev`).

Data licences: the public may only see Twelve Data prices, or anything calculated from them, on its paid Venture plan; the free plan is for private testing. Don't add yfinance, Finnhub or FMP to the public site. See "Data sources and licences" in `docs/ARCHITECTURE.md`. Keep providers behind the interfaces in `ant_pipeline/sources/`.

Web: Next.js on Vercel reads from Supabase into cached pages that refresh every few minutes, so the DB is hit once per refresh, not per visitor. Every card shows "updated X min ago". Easy/Advanced is one switch for the whole site, client-side only (both versions come from the same AI call). The live site still runs in sample mode: seeded, deterministic data from `src/content/sample/` and a site-wide "sample data" banner. The banner must show whenever sample data does.

Web structure:
- **Where text lives:** never type words into a component (ESLint fails). Fixed text goes in both dictionaries; changing text is a piece in `map.json`, saved with `make_word_rows` so English and Korean update together or not at all. See "Where text lives" in `docs/ARCHITECTURE.md`.
- **Same rules twice:** weather, move type and company health grades are in `src/lib/analysis.ts` (sample data) and `pipeline/ant_pipeline/signals.py` (real data). Change both together, then run `npm run sample:export`; a pipeline test compares their answers.
- **Content that changes over time:** `src/content/map.json` lists every piece (where it shows, `madeBy` data / rules / ai, how often). Pages read pieces with `getContent()` from `@/content`, never from the sample files (ESLint blocks it). To add a piece, add it to `map.json`, `src/content/types.ts`, the sample and `pipeline/ant_pipeline/content_models.py`, then run `npm run sample:export`; the type check and pipeline tests fail if they disagree. The pipeline reads the same file through `ant_pipeline/content_map.py`. Text that changes from day to day never goes in the dictionaries; only `ai` pieces may be written by the AI, and those are words only. Each `ai` piece has a `brief`: the question that place must answer, sent to the AI writer with every request. Change it there, not in the prompt.
- **Sample or live:** `DATA_MODE` (`src/content/mode.ts`) picks the store: `sample` (default, with the banner) or `live` (Supabase table `site_content`). `getContent()` returns null when a piece was never published; show `<NotReady>`, never sample data. Quizzes, buttons and explanations are fixed content and the same in both.
- **i18n:** every route lives under `app/[lang]/` (that folder holds the root layout). `src/proxy.ts` redirects un-prefixed URLs using the `ant-lang` cookie, then `Accept-Language`. UI strings live in `src/i18n/dictionaries/{en,ko}.ts` (zh/hi were removed until a native speaker can review them); `en.ts` is the source and its `Dictionary` type forces the others to have the same keys. Server components get strings via `getI18n()` (uses `next/root-params`); client components receive only the strings they need as props. Format numbers and dates with `src/lib/format.ts` (Intl, locale-aware). Never translate at runtime.
- **Themes:** CSS variables in `src/app/globals.css`, switched by `data-theme` (no attribute = follow the device's light/dark; `light` / `dark` / `warm` override) and `data-updown` on `<html>`. Up/down colors follow the US convention in every language (green up, red down); Settings can flip them to red up, blue down. Warnings use the `alert` colors, never up/down. `ThemeScript` applies saved choices before paint. The canvas chart (TradingView Lightweight Charts, attribution required) reads the same variables via `src/lib/chart-colors.ts` and rebuilds on change. Use the Tailwind tokens (`text-up`, `bg-panel`, ...), never hard-coded colors.
- **Easy / Advanced:** `data-mode` on `<html>`, saved on the device, Easy by default (`src/lib/view-mode.ts`, `<ModeToggle>`). Both versions are rendered; hide one with the Tailwind variants `easy:hidden` / `adv:hidden`, or use `<Swap easy adv>`. Easy must never show trading terms (P/E, RSI, 200-day average, short covering, VIX): give a new label an everyday version (`easy…` keys in the dictionaries) or make it Advanced only.
- **Short phone pages:** long lists use `<MoreList>` (a few rows, then "Show all"), side panels use `<Panel>` (one line on phones that opens with a tap).
- **Trust:** each explanation has a `basis` (`official`, `news`, `none`) set by code, not by the AI. Sample mode must stay `noindex`.
- **Search and speed:** every page makes its metadata with `pageMeta()` (never set `robots` by hand), and its text must be in the first HTML: no `loading.tsx` or `<Suspense>` around main content. A title says up or down only with real closing prices. See "Speed and search engines" in `docs/ARCHITECTURE.md`.
- **App name:** only in `src/i18n/brand.json`; use `brand.en` / `brand.ko` in the dictionaries.
- **Icons:** lucide-react only; no emoji in the UI. Shared badges (weather, move kind, value) live in `src/components/Badges.tsx`.
- **My index:** the user's own equal-weight basket, stored in localStorage (`src/lib/my-index.ts`, free limit 5) until sign-in; return and DCA math in `src/lib/index-math.ts`.
- **Diary, streak, recap, account:** strings in `src/i18n/dictionaries/me.{en,ko}.ts` (`dict.me`). Everything is stored on the device first (`src/lib/diary.ts`, `streak.ts`); `src/lib/cloud.ts` syncs it after sign-in (newest version of a note wins, deletes leave an empty marker). Pure logic with tests: `diary-model.ts`, `market-days.ts`. `lib/journal.ts` ("why I bought") is a view of the diary. Put `<MarkToday />` on, or call `markToday()` from, anything that should count for the streak; never count trades. Diary text is shown exactly as written, never translated or sent to an AI. If what we store changes, update `/privacy` and `docs/ACCOUNTS.md` too.
- **Terms** (`/terms`): words in `terms.{en,ko}.ts`; the owner's name, state, public email and the date are in `src/lib/owner.ts`. If what the service does changes, update them with `/privacy`. Never soften section 2 (no advice) or remove the exceptions in section 12; the reasons are in `docs/LEGAL.md`. Never put a home address or phone number in the repo: it is public.
- **Play:** quiz scoring is pure code in `src/lib/play.ts`, words in `dict.play`, last answers in localStorage (`src/lib/play-store.ts`). For fun only: describe habits, never suggest what to buy, and don't call the type test "MBTI" as a product name (trademark).
- **Today's why?** (`/play/why`, `/play/why/[n]`): one real past price move a day. Questions are in `src/content/why-quiz.json`, rules in `src/lib/why.ts` (no imports, so Node tests and `shorts/` load it directly). Real events only: every question needs a news source you have read that states the closing move and the reason, and wrong answers must be false but harmless. The day changes at midnight New York time; only the asked question is sent to the browser. The list starts over after the last question, so only add at the end. English and Korean sit side by side in that one file and `npm test` fails if either is missing; it is fixed content, the same with sample or live data. Shared text shows squares, never the answer.
- **Ant match** (`/play/match/[code]?ant=`): the friend's result travels in the link; nothing is stored on a server.
- **Company comparison** (`src/lib/peers.ts`, `<PeerCard>`): rules pick the biggest difference, never the AI. When a stock is added to `coverage.py`, put it in `PEER_GROUPS` if it has a rival there. See "Who decides what" in `docs/ARCHITECTURE.md`.
- **Then vs now** (`/then-vs-now`): real history in `src/content/past-markets.json`, the same with sample or live data, never edited by hand: run `python -m ant_pipeline.past_markets` after each quarterly Fed release (March, June, September, December) and commit the file (`SEC_USER_AGENT` is needed for the funds; a part that fails keeps its last numbers). Events and dates are in `src/lib/past-markets.ts`, words in `past.{en,ko}.ts`. Charts that compare lines use `<CompareChart>` and the `--series-*` colors.
- **Shorts:** `shorts/make-short.mjs` turns a question into a 30-second MP4 plus a title and description (needs `npm ci` in `apps/web` for the fonts, Playwright and ffmpeg; `--check` only tests that the words fit). All its words are in `shorts/text.json`. `shorts/cards.mjs` draws the link pictures in `apps/web/public/share`. The "Make a short" workflow runs it by hand on GitHub; nothing is uploaded to YouTube.
- **Analysis:** `src/lib/analysis.ts` holds the rule-based "big picture" (trend-as-weather), "move check-up", value check and company health logic. It is meant to move into the Python pipeline in Phase 2; keep it pure and descriptive (no buy/sell wording).
- **Layout:** mobile-first with a bottom tab bar below `md` (mirrors the planned Expo app), top nav above. On computers pages fill the window (`max-w-wide`, set in `globals.css`): one wide card split in two at the top (a big word or sentence, and its numbers), then a main column plus a side column; stocks are a table in one white card. Never one long centered column. The look to match, with and without prices, is Dongmin's design canvas (https://claude.ai/artifact/CGRmBKjBnrQN7QBoYwccYN). `<Page narrow>` is only for long text, quizzes and small forms. Check a layout change at 390, 1280 and 1920 px.

Cross-boundary contract: `StockSummary` in `pipeline/ant_pipeline/schemas.py` mirrors `apps/web/src/lib/types.ts` — **keep them in sync** when changing either (web uses camelCase and adds price/name/updatedAt fields). Pydantic models are strict (`extra="forbid"`); AI output that fails validation must be retried, then logged and alerted, never saved.

AI text is published only through `ant_pipeline/explain.py`: write, rule check, second-AI check (`fact_check.py`, always a different company than the writer), then save both languages. Never save AI text another way. `python -m ant_pipeline.check_eval` tries the check on known true and made-up texts (needs both AI keys) and `python -m ant_pipeline.past_moves` tries the writer on real past moves; run both before changing a prompt or model (the "Test the AI" workflow does). No text may give advice or predictions (`advice_in`, both languages).

The morning email (`ant_pipeline/morning_email.py`) only repeats published content; its texts are in `apps/web/src/i18n/email/{en,ko}.json`. Preview: `python -m ant_pipeline.morning_email --preview out/ --content tests/fixtures/sample_content.json`.

Security model: pipeline writes with the Supabase secret key (server only); web reads with the publishable key, server-side, with RLS (market tables read-only, user tables owner-only; new tables need explicit grants, and `supabase/ci/privacy_test.sql` must cover them). `site_content` rows are readable by anyone only when `is_public`; the pipeline sets it from `needsPrices` and `SHOW_PRICES`. A new outside service (ads, analytics, payments) must be added to the content security policy in `apps/web/next.config.ts`. Env var list is in `.env.example`.

## Next.js version

`apps/web` uses Next.js 16 / React 19 / Tailwind 4, which has breaking changes from older versions. Per `apps/web/AGENTS.md`, read the relevant guide in `apps/web/node_modules/next/dist/docs/` before writing Next.js code and heed deprecation notices. `next dev` rewrites `AGENTS.md`; committing that change keeps the tree clean.
