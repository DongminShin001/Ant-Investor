# Ant Investor architecture

Ant Investor explains, in plain words, **why a stock went up or down today**, plus a
small macro panel (Fear & Greed, key indicators, economic calendar). It has an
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
        FG[Own Fear & Greed calc<br/>VIX, momentum, breadth]
    end

    CD{"2. Change detection<br/>moved ≥2%? volume spike?<br/>new news? older than 24h?"}
    REUSE[Reuse last summary<br/>no AI call]

    subgraph Queue["3. Queue (Upstash QStash)"]
        J1[Batch of ~20 tickers]
        J2[Batch of ~20 tickers]
        DLQ[(Dead-letter queue)]
    end

    subgraph AI["4. Summarize"]
        GEM[Gemini Flash<br/>one call per batch]
        GROQ[Groq<br/>fallback]
        VAL[Pydantic validation<br/>+ sanity rules]
    end

    subgraph Store["5. Store"]
        SB[(Supabase Postgres<br/>history)]
        RD[(Upstash Redis<br/>latest snapshot)]
    end

    subgraph Serve["6. Serve"]
        WEB[Next.js on Vercel<br/>static pages, refreshed every few min]
        CDN((Vercel CDN))
        APP[Expo mobile app]
    end

    USERS([Visitors])

    CRON --> YF & FH & FRED & FG --> CD
    CD -- no --> REUSE
    CD -- yes --> J1 & J2
    J1 & J2 --> GEM
    GEM -- error / rate limit --> GROQ
    GEM & GROQ --> VAL
    VAL -- invalid after retries --> DLQ
    VAL -- valid --> SB & RD
    RD --> WEB --> CDN --> USERS
    RD --> APP --> USERS
```

## Step by step

| Step | What happens | Why this way |
|---|---|---|
| **Schedule** | GitHub Actions cron starts the pipeline every 30 min during US market hours and hourly or less often otherwise (nights, weekends). | Free for public repos and generous for private ones. No server to run. |
| **1. Fetch** | Python pulls prices/volume (yfinance), news and the economic calendar (Finnhub), macro series (FRED), and the inputs for our own Fear & Greed score. | All have free tiers. yfinance is fine for a prototype; for a paid product we move to FMP or Polygon (Phase 6). |
| **2. Change detection** | `pipeline/ant_pipeline/change_detection.py` decides per ticker: re-analyze only if the price moved ≥2% since the last summary, volume is ≥2x its 20-day average, there is new news, or the summary is >24h old. | **Biggest cost saver.** On a normal day most stocks are quiet and keep yesterday's summary. |
| **3. Queue** | Tickers that need work are split into batches of ~20 (`batching.py`) and put on Upstash QStash. Each batch is retried automatically; after repeated failures it goes to a dead-letter queue instead of being lost. | One slow or failing batch never blocks the rest, and a crash in the middle is recoverable. |
| **4. Summarize** | A worker sends each batch to **Gemini Flash in one call** and asks for strict JSON. If Gemini errors or hits its rate limit, it falls back to **Groq**. The JSON is checked against `schemas.py` (Pydantic): wrong tickers, missing fields, made-up sentiment values or over-long text are rejected and retried. | 20 stocks per call means ~20x fewer AI calls. Validation means bad AI output never reaches users. |
| **5. Store** | Valid summaries go to **Supabase Postgres** (full history, for charts and the "why it moved" timeline) and the latest snapshot goes to **Upstash Redis**. | Postgres is the source of truth; Redis is a fast, cheap read cache. |
| **6. Serve** | The Next.js site on Vercel reads only from Redis and is rendered as static pages that refresh every few minutes (ISR). Vercel's CDN serves those pages to every visitor. The mobile app (Phase 5) reads the same cache. | A visitor costs one CDN hit, not a database query or AI call. |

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
| yfinance / Finnhub / FRED | Free | Free, then ~$20-30 for FMP/Polygon | No |
| Supabase | Free tier | Free, Pro (~$25) once data grows | Barely (only writes from the pipeline) |
| Upstash Redis + QStash | Free tier | Free or a few dollars | Barely (pages are cached, so Redis is read once per refresh, not per visitor) |
| Vercel | Hobby (free) | **Pro (~$20)**, required for anything commercial such as ads | **Yes, slowly:** bandwidth. Pro includes a large monthly transfer allowance; beyond it you pay per GB. |

**Do I pay more when 1,000 or 100,000 people visit?** Not for AI, data or the
database, because visitors only read cached results. The one thing that grows is
web bandwidth on Vercel. Keeping pages light (no heavy images, charts drawn in
the browser) keeps that low, and ad revenue grows with the same traffic.

## Security

- API keys live only in GitHub Actions Secrets and Vercel env vars, never in the repo. See `.env.example` for the list.
- The pipeline writes with Supabase's `service_role` key (server only).
- The web app uses the `anon` key, and row-level security makes market tables read-only and user tables visible only to their owner (`supabase/migrations/`).
- The web app gets a **read-only** Redis token.

## Repo layout

```
apps/web/            Next.js + TypeScript + Tailwind (web app)
pipeline/            Python package: schemas, change detection, batching (+ fetchers, AI in Phase 2)
supabase/migrations/ SQL schema, applied in filename order
supabase/ci/         CI-only stub so migrations can be tested on plain Postgres
docs/                This file
ROADMAP.md           The agreed scope checklist + change log
```
