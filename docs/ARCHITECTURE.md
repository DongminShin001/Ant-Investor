# Ant Investor architecture

Ant Investor explains, in plain words, **why a stock went up or down today**, plus a
small macro panel (Ant Mood Meter, key indicators, economic calendar). It has an
**Easy** view for beginners and an **Advanced** view with the details.

The one rule behind the whole design:

> **Users never trigger AI or data-provider calls.** A scheduled job does all the
> expensive work a few times an hour and saves the results. Every visitor reads
> the same saved results.

So 10 visitors and 100,000 visitors cost the same for AI and data. Only web
hosting bandwidth grows with traffic (see [Cost](#cost)).

## Diagram

```mermaid
flowchart LR
    subgraph Schedule["GitHub Actions cron"]
        CRON["Every 30 min in US market hours<br/>hourly or less otherwise"]
    end

    subgraph Fetch["1. Fetch (Python)"]
        YF[yfinance<br/>prices, volume]
        FH[Finnhub<br/>news, econ calendar]
        FRED[FRED<br/>CPI, rates, yields]
        MM[Ant Mood Meter<br/>VIX, momentum, breadth]
    end

    CD{"2. Change detection<br/>moved ≥2%? volume spike?<br/>new news? older than 24h?"}
    REUSE[Reuse last summary<br/>no AI call]

    subgraph AI["3. Summarize, ~20 tickers per batch"]
        GEM[Gemini Flash<br/>one call per batch<br/>headlines in the prompt]
        GROQ[Groq<br/>fallback]
        VAL[Pydantic validation<br/>+ sanity + grounding rules]
        FAIL[Log + Sentry alert<br/>keep last good summary]
    end

    subgraph Store["4. Store"]
        SB[(Supabase Postgres<br/>history + latest)]
    end

    subgraph Serve["5. Serve"]
        WEB[Next.js on Vercel<br/>cached pages, refreshed every few min]
        CDN((Vercel CDN))
        APP[Expo mobile app]
    end

    USERS([Visitors])

    CRON --> YF & FH & FRED & MM --> CD
    CD -- no --> REUSE
    CD -- yes --> GEM
    GEM -- error / rate limit --> GROQ
    GEM & GROQ --> VAL
    VAL -- invalid after retries --> FAIL
    VAL -- valid --> SB
    SB --> WEB --> CDN --> USERS
    SB --> APP --> USERS
```

## Step by step

| Step | What happens | Why this way |
|---|---|---|
| **Schedule** | GitHub Actions cron starts the pipeline every 30 min during US market hours and hourly or less often otherwise (nights, weekends). Cron can start late or skip a run, so a Sentry alert fires when the newest data is older than expected. | Free for public repos and generous for private ones. No server to run. |
| **1. Fetch** | Python pulls prices/volume (yfinance), news and the economic calendar (Finnhub), macro series (FRED), and the inputs for our own market mood score, the **Ant Mood Meter**. | All have free tiers. yfinance is for the prototype only: its terms forbid commercial use, so we switch to FMP or Polygon before ads go live (Phase 4). |
| **2. Change detection** | `pipeline/ant_pipeline/change_detection.py` decides per ticker: re-analyze only if the price moved ≥2% since the last summary, volume is ≥2x its 20-day average, there is new news, or the summary is >24h old. | **Biggest cost saver.** On a normal day most stocks are quiet and keep yesterday's summary. |
| **3. Summarize** | Tickers that need work are split into batches of ~20 (`batching.py`). Each batch goes to **Gemini Flash in one call**, with that ticker's fetched headlines in the prompt, asking for strict JSON. On error or rate limit it falls back to **Groq**. The JSON is checked against `schemas.py` (Pydantic): wrong tickers, missing fields, made-up sentiment values, over-long text, or drivers that don't cite a fetched headline are rejected and retried. A ticker with no relevant news gets "no clear news" rather than a guess. A batch that still fails is logged and alerted; the last good summary stays up. | 20 stocks per call means ~20x fewer AI calls. ~25 batches fit easily in one cron run, so no separate queue is needed. Grounding keeps the AI from inventing reasons. |
| **4. Store** | Valid summaries go to **Supabase Postgres**, which holds both the full history (charts, "why it moved" timeline) and the latest rows the site shows. | One source of truth, one set of keys. |
| **5. Serve** | The Next.js site on Vercel reads from Supabase and renders cached pages that refresh every few minutes. Vercel's CDN serves those pages to every visitor, and each card shows "updated X min ago". The mobile app (Phase 5) reads the same tables. | A visitor costs one CDN hit, not a database query or AI call: Supabase is read once per page refresh. |

A Redis cache or a QStash queue can be added later (Phase 6) if Supabase reads or run times ever become a problem.

## Content map

`apps/web/src/content/map.json` is the one list of everything on the site that changes
over time. Each row says where the piece shows, who makes it, from what, how often, how
old it may get before we alert.

- **`data`** is copied from a provider, **`rules`** is calculated by our code, **`person`** is
  written by a person, **`ai`** is written by the AI. The AI only ever writes `ai` pieces, and those are words: never
  prices, percentages or weather labels.
- Pieces are separate, so one that fails keeps its last good version while the rest update.
- Pages read pieces through `src/content/index.ts` only, so moving a piece from sample to
  real data does not touch any page. The web type check and a pipeline test both fail if
  the map and the code disagree.
- Words are saved in English and Korean together, or not at all.
- Fixed text (buttons, names, Ant school, past crashes) stays in `src/i18n/dictionaries/`
  and no job writes to it.

## Sample mode and real mode

`DATA_MODE` is the one switch. Both modes use the same map, the same data shapes
(`src/content/types.ts`) and the same pages; only where the data comes from differs.

| | `DATA_MODE=sample` (default) | `DATA_MODE=live` |
|---|---|---|
| Data from | `src/content/sample/` | Supabase table `site_content` |
| Banner | "Preview with sample data" on every page | None |
| Something is missing | Never happens | "This isn't ready yet", never sample data |
| Database is down | Not used | The last good pages stay up |
| Keys missing | Not needed | The build fails, so the old site stays up |

Pages are refreshed from the database at most every 5 minutes. The pipeline checks every
value against `content_models.py` before saving it, and a test runs the web app's sample
content through the same models, so sample and real data cannot drift apart.

Fixed content (buttons, Ant school, the quizzes) is the same in both modes.

## Is it made up? The fact check

AI text is published only by `ant_pipeline/explain.py`:

```mermaid
flowchart LR
    F[Facts we fetched<br/>numbers + headlines] --> W[Writer AI<br/>Gemini]
    W --> R{Our rules<br/>numbers match? headline exists?<br/>no advice?}
    R -- ok --> C{Checker AI, other company<br/>Groq<br/>which fact supports each claim?}
    C -- all supported --> P[(Publish en + ko together)]
    R -- problem --> W
    C -- unsupported claim --> W
    R & C -- still bad after 3 tries --> H[Hold back, log, alert<br/>site keeps what it had]
```

- **Rules first:** free and exact. They catch wrong numbers, invented headline ids, advice and
  predictions, and "heavy volume" on a quiet day.
- **Then the second AI:** it must point at the fact behind each claim. Our code confirms that
  fact exists, so the checker cannot simply say "looks fine".
- **Not checked means not published.** If the writer is down, the two swap roles. If only one
  provider works, nothing new is published.
- Every attempt is saved in `content_checks` for the weekly check by a person. Two AIs can
  still miss the same mistake, so that check stays.
- An explanation shows only next to the day it was written for. If today's was held back, the
  site says it is still checking instead of showing yesterday's reason for today's move.

Not built yet: the jobs that fetch real prices, numbers and news and call this code on a
schedule, and sending the alerts.

## How sure are we?

Every explanation carries a `basis`, set by our code from the headline it cites:

| `basis` | Label | When |
|---|---|---|
| `official` | Company confirmed | It cites an SEC filing. The filing is a fact; that it moved the price is still our reading, and the page says so. |
| `news` | From the news | It cites a news headline |
| `none` | Reason unclear | It cites nothing |

**SEC filings** (`ant_pipeline/sec.py`) are free and official. The stock page explains each one
with a fixed text per form and 8-K item, so no AI is involved. `filing_headlines` offers the
same filings to the AI writer as evidence.

**Reader reports** are the one thing a visitor can write: `POST /api/reports` adds one row to
`explanation_reports`. The public key can insert there but not read, one device counts once per
explanation, and a daily limit stops floods. It never calls an AI.

**The weekly check** (`ant_pipeline/accuracy.py`):

1. `accuracy pick` puts up to 20 random explanations of last week, plus the reported ones, in
   `explanation_reviews`.
2. A person opens that table in Supabase and fills in `verdict` (`right`, `partly`, `wrong`,
   `unclear`). A wrong one also needs `fixed_en` and `fixed_ko`, and the source if there is one.
3. `accuracy publish` replaces wrong explanations on the site, lists them, and publishes the
   week's score. A week with anything unchecked is not published.

Reported explanations never count in the score, because they are not picked at random.

## Easy vs Advanced

Each AI summary has both versions, written in the same call:

- **Easy:** one sentence, ≤200 characters ("Chip demand news lifted the stock.").
- **Advanced:** a paragraph with the main drivers, plus a list of 1-5 drivers.

The toggle is client-side only, so it needs no extra data or AI call.

## Cost

Rough monthly picture. **Prices change; check each provider's pricing page before launch.**

| Item | Prototype (Phases 1-3) | After launch (Phase 4+) | Grows with visitors? |
|---|---|---|---|
| GitHub Actions cron | Free | Free | No |
| Gemini Flash / Groq | Free tier | Free tier or a few dollars | **No** (runs on a schedule) |
| yfinance / Finnhub / FRED | Free | ~$20-30 for FMP/Polygon (required before ads) | No |
| Supabase | Free tier | Free, Pro (~$25) once data grows | Barely (pages are cached, so it is read once per refresh, not per visitor) |
| Vercel | Hobby (free) | **Pro (~$20)**, required for anything commercial such as ads | **Yes, slowly:** bandwidth. Pro includes a large monthly transfer allowance; beyond it you pay per GB. |

**Do I pay more when 1,000 or 100,000 people visit?** Not for AI, data or the
database, because visitors only read cached results. The one thing that grows is
web bandwidth on Vercel. Keeping pages light (no heavy images, charts drawn in
the browser) keeps that low, and ad revenue grows with the same traffic.

## Data accuracy

Trust is the product, so every number and every "why" must be checkable. The rules:

| Area | What we do | Why |
|---|---|---|
| Prices | Use split/dividend-adjusted daily closes. Cross-check each close against a second source (FMP vs yfinance during the prototype, later two licensed feeds); if they differ by >0.5%, keep yesterday's data and alert. | A bad split adjustment shows a fake -75% "crash". |
| Context | Store daily moves of the S&P 500, Nasdaq and the stock's sector ETF (XLK, XLY, ...). | "Market-wide" vs "only this stock" becomes a measurement, not an AI guess. |
| Events | Earnings calendar and dividend/split dates from Finnhub. | An earnings-day move is labeled as such even if headlines are slow. |
| Fundamentals | P/E, 5-year P/E average, revenue growth, profit margin, debt/equity from FMP, refreshed after each quarterly report. Shown with the "as of" quarter. | Value check and company health depend on them. |
| Short interest | FINRA twice-monthly data, always shown with its "as of" date. | It is never real-time; saying so avoids false precision. |
| News | Keep only headlines where the ticker is the subject (title or first sentence), dedupe near-identical stories, keep source, URL and timestamp. Only news from the 24h before the move counts. | Irrelevant or late news is the main cause of wrong "why" answers. |
| AI | Temperature 0. Prompt contains the numbers and numbered headlines; each driver must cite a headline ID. A rule check after validation rejects drivers that contradict the numbers (e.g. "heavy volume" when volume < 1x, "market-wide" when the index moved < 0.3%). No headline = "no clear news". | Grounding plus a numeric sanity check catches most made-up reasons. |
| Move type | Chosen by rules (`analysis.ts`, moving to Python), not by the AI, so the badge is reproducible. The AI only writes the words. | Same inputs always give the same label. |
| Freshness | Every row stores `as_of`; the UI shows "updated X ago" and a stale warning after 72h. Sentry alerts when the newest data is older than expected. | Old data shown as new is worse than no data. |
| Feedback | "This explanation looks wrong" writes to a Supabase table; reports are reviewed weekly with 20 random spot-checks, and the result is public on `/accuracy`. | Measures whether the rules above work. |

## Security

- API keys live only in GitHub Actions Secrets and Vercel env vars, never in the repo. See `.env.example` for the list.
- The pipeline writes with Supabase's secret key (server only).
- The web app reads with the publishable key, on the server, and row-level security makes market tables read-only and user tables visible only to their owner (`supabase/migrations/`).

## Repo layout

```
apps/web/            Next.js + TypeScript + Tailwind (web app)
pipeline/            Python package: schemas, change detection, batching (+ fetchers, AI in Phase 2)
supabase/migrations/ SQL schema, applied in filename order
supabase/ci/         CI-only stub so migrations can be tested on plain Postgres
docs/                This file
ROADMAP.md           The agreed scope checklist + change log
```
