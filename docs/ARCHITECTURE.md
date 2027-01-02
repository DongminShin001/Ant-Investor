# Antvestor architecture

Antvestor explains, in plain words, **why a stock went up or down today**, plus a
small macro panel (Ant Mood Meter, key indicators, economic calendar). It has an
**Easy** view for beginners and an **Advanced** view with the details.

The one rule behind the whole design:

> **Users never trigger AI or data-provider calls.** A scheduled job does all the
> expensive work a few times an hour and saves the results. Every visitor reads
> the same saved results.

So 10 visitors and 100,000 visitors cost the same for AI and data. Only web
hosting grows with traffic (see [Cost](#cost)): bandwidth, and one small count per visitor a day.

## Diagram

```mermaid
flowchart LR
    subgraph Schedule["GitHub Actions cron"]
        CRON["After the US close<br/>two retries for what failed"]
    end

    subgraph Fetch["1. Fetch (Python)"]
        TD[Twelve Data<br/>daily prices, volume]
        GD[GDELT<br/>news headlines]
        GOV[Official agencies<br/>CPI, rates, jobs, stress index]
    end

    CD{"2. Check + calculate<br/>right day? believable?<br/>weather, move type"}
    REUSE[Keep the last good data<br/>say so on /status]

    subgraph AI["3. Summarize, ~20 tickers per batch"]
        GEM[Gemini Flash<br/>one call per batch<br/>headlines in the prompt]
        GPT[gpt-oss-120b through<br/>Vercel AI Gateway<br/>fallback]
        VAL[Pydantic validation<br/>+ sanity + grounding rules]
        FAIL[Log + failed run (GitHub emails)<br/>keep last good summary]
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

    CRON --> TD & GD & GOV --> CD
    CD -- bad or missing --> REUSE
    CD -- good --> SB
    CD -- numbers + headlines --> GEM
    GEM -- error / rate limit --> GPT
    GEM & GPT --> VAL
    VAL -- invalid after retries --> FAIL
    VAL -- valid --> SB
    SB --> WEB --> CDN --> USERS
    SB --> APP --> USERS
```

## Step by step

| Step | What happens | Why this way |
|---|---|---|
| **Schedule** | `.github/workflows/update-data.yml` runs once after the US close and twice more to redo only what failed. Off until the repo variable `LIVE_JOBS` is `on`. | We show closing prices, so running more often would change nothing. No server to run. |
| **1. Fetch** | `ant_pipeline/run.py` gets daily prices (Twelve Data), headlines (GDELT) and economic numbers (the agencies that make them) for the stocks in `coverage.py`. Each provider sits behind an interface in `sources/`, so it can be swapped by writing one class. | See [Data sources](#data-sources-and-licences) for what each may be used for. |
| **2. Check and calculate** | Prices of the wrong day, impossible prices and moves above 35% (usually a split error) are refused. `signals.py` then calculates weather and move type, and one stock's pieces are saved together. | A stock never shows a price from one day beside a reason from another. `change_detection.py` is for running several times a day and is not used yet. |
| **3. Summarize** | Tickers that need work are split into batches of ~20 (`batching.py`). Each batch goes to **Gemini Flash in one call**, with that ticker's fetched headlines in the prompt, asking for strict JSON. When the newest Flash model is overloaded, the next free Gemini model writes (`GEMINI_MODELS` in `llm.py`). If none answers, it falls back to **gpt-oss-120b** (OpenAI's open model) through Vercel AI Gateway, with five stocks per call; the job waits when a limit per minute is reached. After ten minutes no new text is started, and the next scheduled run writes the rest. The JSON is checked against `schemas.py` (Pydantic): wrong tickers, missing fields, made-up sentiment values, over-long text, or drivers that don't cite a fetched headline are rejected and retried. A ticker with no relevant news gets "no clear news" rather than a guess. A batch that still fails is logged and alerted; the last good summary stays up. | 20 stocks per call means ~20x fewer AI calls. ~25 batches fit easily in one cron run, so no separate queue is needed. Grounding keeps the AI from inventing reasons. |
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

## Where text lives

No component contains words a reader sees. Switching the language swaps every string because
each one is looked up by language:

| Text | Lives in | Changed by |
|---|---|---|
| **Fixed** (buttons, titles, explanations, `aria-label`s) | `src/i18n/dictionaries/en.ts` and `ko.ts`, same keys in both | A person, in a pull request |
| **Changing** (why it moved, market sentence, notes) | Its own row in `map.json`, saved in `site_content` once per language | The pipeline |

To add text:

1. Fixed: add the key to `en.ts` and `ko.ts`. The type check fails if a language misses it.
   Server components read it with `getI18n()`; client components get it as a prop.
2. Changing: add a piece as described in the content map above. An AI update names its piece
   (`key` + ticker), so it can only ever replace that text, never a page.
3. Save words with `make_word_rows` (`explain.py` does this for AI text). It refuses to build
   rows unless English and Korean are both there and valid, and one save is one database
   transaction, so both languages change together or neither does.

ESLint fails on words typed directly into a component.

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

**Private test links.** In Vercel, `DATA_MODE=live`, `SUPABASE_URL` and
`SUPABASE_PUBLISHABLE_KEY` are set for Preview only, so every pull request's Vercel link shows
the real saved data, while the public site (Production) stays on sample data. Settings only
reach builds made after they were saved.

Pages are refreshed from the database at most every 5 minutes. The pipeline checks every
value against `content_models.py` before saving it, and a test runs the web app's sample
content through the same models, so sample and real data cannot drift apart.

Fixed content (buttons, Ant school, the quizzes) is the same in both modes.

## Who decides what

Each step has one owner, so a mistake is easy to find and the AI can never invent a number.

| Step | Who | Example |
|---|---|---|
| 1. Collect | Data jobs | Headlines, company reports, economic numbers |
| 2. Choose what matters | Our rules | Which headline is about the company, which difference from its rivals is biggest, which past event fits the news |
| 3. Explain | Writer AI, with the section's `brief` from `map.json` | One or two sentences, only from the facts of step 1 |
| 4. Check | Our rules, then a second AI from another company | See the next section |
| 5. Show | The site, from the saved copy | The same text for every reader |

Rules choose because they give the same answer every time, can be tested and cost nothing.

- **Company comparison** (`src/lib/peers.ts`): sales growth, profit margin and debt next to companies in the
  same business (groups set by hand), or next to every company with numbers when we follow no rival.
  Gap = distance from the middle of the others, divided by how far companies usually are from the
  middle. The biggest gap comes first. Loans are never compared with "everything owed". The sentences are fixed
  text, so this works on days without news and without prices or AI.
- **Past comparison** (`topicInNews` in `src/lib/past-markets.ts`): only the day's three biggest economy
  stories count, in their order. The home page shows that chart, or wars when none fits.

## Is it made up? The fact check

AI text is published only by `ant_pipeline/explain.py`:

```mermaid
flowchart LR
    F[Facts we fetched<br/>numbers + headlines] --> W[Writer AI<br/>Gemini]
    W --> R{Our rules<br/>numbers match? headline exists?<br/>no advice?}
    R -- ok --> C{Checker AI, other company<br/>gpt-oss-120b<br/>which fact supports each claim?}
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

The jobs in `run.py` call this code. Without both AI keys everything else still runs, and
the site says explanations have not started.

## Data sources and licences

Checked on 2026-12-28. "Public" means shown on a website anyone can open.

| Source | Used for | Public use | We must show |
|---|---|---|---|
| [Twelve Data](https://support.twelvedata.com/en/articles/18932660-how-you-can-use-the-data) | Prices, funds that follow the indexes | Only from the Venture plan (from $149/month). The free plan is for private testing. This also covers signals calculated from the prices. | "Data provided by Twelve Data" near the data |
| [Bureau of Labor Statistics](https://www.bls.gov/developers/termsOfService.htm) | US inflation and jobs | Yes | Their sentence (`dict.footer.official`) and the day we fetched it |
| [New York Fed](https://www.newyorkfed.org/privacy/termsofuse) | The Fed's rate range | Yes, also for business | Their notice (`dict.footer.official`) |
| US Treasury, [Fed H.10](https://www.federalreserve.gov/releases/h10/) | 10-year rate; won per dollar (every Monday) | Yes, US government work | Nothing |
| [Office of Financial Research](https://www.financialresearch.gov/financial-stress-index/) | Financial Stress Index, for the Ant Mood Meter | Yes, US government work. Only the finished index: its ingredients (VIX and others) belong to companies. | Credit and link |
| [SEC EDGAR](https://www.sec.gov/search-filings/edgar-application-programming-interfaces) | Company filings, and sales, profit and debt for company health | Yes, free and official | Nothing, but every request must name a contact email (`SEC_USER_AGENT`) |
| [Fed Financial Accounts (Z.1)](https://www.federalreserve.gov/releases/z1/) | Price history of all US shares, every quarter, for `/then-vs-now` | Yes, [public domain](https://www.federalreserve.gov/disclaimer.htm). Skip its Dow Jones row: that belongs to a company | Credit the Federal Reserve |
| [Fed H.15](https://www.federalreserve.gov/releases/h15/) | The Fed's average rate per month, for `/then-vs-now` | Yes, public domain | Credit the Federal Reserve |
| [SEC Form N-PORT](https://www.sec.gov/data-research/sec-markets-data/form-n-port-data-sets) | Monthly returns of funds (SPY, QQQ, sectors) for `/then-vs-now`, since mid-2019 | Yes, [may be copied](https://www.sec.gov/privacy) | Credit the SEC; needs `SEC_USER_AGENT` |
| [GDELT](https://gdeltproject.org/about) | Finding headlines and press releases (title and link), from its [public files](https://blog.gdeltproject.org/?p=14974): one download covers every stock, without the search API's limit | Yes, any use | Credit and link |

Not usable for a public site: yfinance (personal use only), Finnhub (personal use unless they
approve in writing), FMP (separate display agreement), and **FRED**: its
[full terms](https://fred.stlouisfed.org/legal/terms/) forbid saving its content in a database and
commercial use without written consent, even for numbers the government makes. `sources/fred.py`
is unused for that reason.

`python -m ant_pipeline.check_sources` asks the official sources for real, without keys.

## Calendar and mood meter

- **Dates** are copied by hand from each agency's yearly schedule into `release_calendar.py`. The log
  warns 60 days before a list ends, and `/status` reports the calendar once it has.
- **Results** show only for the release they belong to: a month's number is matched to the report
  that published it, so last month's number never passes for a new result. We show no "market
  expects" number, because no free source may be shown publicly.
- **Ant Mood Meter** (`mood.py`): the share of days in the past five years that were more nervous than
  the latest one, by the OFR Financial Stress Index. It is about two working days late, so the page
  always shows its date. It measures stress, not greed, so the top step is "very calm".

**While testing prices on the free plan, keep that site and its database private.**

## Launching without prices

Decided on 2026-12-28: launch free, without stock prices, and add them when there is money for a
licence. Three settings, all off by default on the live site:

| | Without prices (launch) | With prices (later) |
|---|---|---|
| Pipeline: `TWELVE_DATA_API_KEY` | Empty | Set, on a Venture plan |
| Pipeline and morning email: GitHub variable `SHOW_PRICES` | Empty: price rows are saved as private, email has news only | `on` |
| Web: `SHOW_PRICES` | `off` (default when live) | `on` |
| Home page | US economy news, companies in the news, the daily question, big numbers | Market weather, indexes, movers |
| Stock page | News in plain words, headlines, company filings | Price, chart, weather, why it moved |
| My stocks | News and why you bought | Weather, returns, monthly buying |
| `/weather`, `/big-picture`, `/big-moves`, `/pro` | "This page opens later", hidden from search | Open |
| Data bill | $0 | From $149/month ($124 paid yearly) |

- `needsPrices` in `map.json` marks each piece that is a price or is calculated from one. While
  `SHOW_PRICES` is off, `readPiece()` returns null for them whatever the database holds, so a page
  cannot show one by mistake.
- Without a price source the pipeline still reads the news and filings and writes `stockNews` and
  `marketNews` instead of `stockWhy` and `marketSentence`. They go through the same fact check, and
  one more rule: they must cite a headline and may not mention a share price move, because we have
  no price to check it with (`about_move` in `fact_check.py`).
- `stockHeadlines` and `marketHeadlines` are always published. Without AI keys the pages show these.
  `company_news.py` picks the company ones: the title must be about the company itself (not a
  former employee, or a product sold on Amazon) and about its business (results, deals, courts,
  regulators, bosses, supply). Press releases count only for their sender. Each story is shown
  once, and what several sites report comes first. If nothing passes, the page says there is no
  clear news.

- The publishable key is in every browser, so anyone can read `site_content` without the site.
  Its `is_public` column decides what they get: the pipeline sets it to false for `needsPrices`
  pieces unless its own `SHOW_PRICES` is `on`. A private test site with prices needs both switches.

**To turn prices on:** buy Twelve Data Venture, add `TWELVE_DATA_API_KEY` to GitHub Secrets and the
GitHub variable `SHOW_PRICES=on`, wait for one good run (`/status`), then set `SHOW_PRICES=on` in
Vercel and redeploy. No code changes. To turn them off again, also run
`update site_content set is_public = false` in Supabase, then the update job.
About 25 Ant Pro members at $5.99 cover $149, before payment fees.

To see the launch version with sample data: `SHOW_PRICES=off npm run dev`.

## Speed and search engines

- **Text in the first HTML.** Pages are built ahead of time and their text is in `<main>` from the
  start, so a phone shows it before any script runs and search engines and AI assistants can read
  it. A `loading.tsx` above a page, or `<Suspense>` around its content, makes React send the text
  hidden until a script moves it. Only `/my` and the daily question (`/play/why`) do that, on purpose.
- **`pageMeta()`** (`src/lib/page-meta.ts`) makes the title, description, address, language links,
  link picture and `noindex` of every page. Never return `robots` from a page yourself: even
  `robots: undefined` removes the site-wide "hide sample data" setting (it did, on four pages,
  until 2026-12-30).
- **Hidden from search:** everything in sample mode; always the personal pages, the numbered quiz
  questions and shared match results (they look alike), and stock pages with nothing on them.
- **`/stock-market-today`** is one lasting page for "why is the stock market down today", with new
  content every market day. It says up or down only when we have the closing price; without prices
  it promises the news and says what is missing. No page per day and no page per question: Google
  treats many thin pages as spam.
- **`npm run pages:check`** (after a build, also in CI) reads every built page as a search engine
  first sees it and fails when one of these rules is broken.
- **Name and address.** The app's name is only in `src/i18n/brand.json`; the site, the email and the
  shorts read it from there. After a rename also check the Korean endings after the name (는/은,
  를/을), run `node shorts/cards.mjs` for the link pictures, and look at the logo. The address is
  `antvestor.com` (`www` forwards to it). The site takes it from Vercel by itself; set `SITE_URL` only
  to override it. The morning email needs `SITE_URL` in GitHub.

## Status page

Every run saves `dataStatus`: per job the last try, last success, the trading day it covers,
what failed and `dueBy`, the time new data must have arrived. `/status` compares `dueBy` with
the reader's clock, so it also shows "late" when the schedule or the database itself is down.
Problems stay listed for 90 days. In sample mode the page only says that no live updates run.

## How sure are we?

Every explanation carries a `basis`, set by our code from the headline it cites:

| `basis` | Label | When |
|---|---|---|
| `official` | Company confirmed | It cites an SEC filing. The filing is a fact; that it moved the price is still our reading, and the page says so. |
| `news` | From the news | It cites a news headline |
| `none` | We don't know why | It cites nothing |

**Before any reason** the page says whether the whole market moved or just this stock
(`move_scope` in `signals.py` and `analysis.ts`). `headlines.py` keeps only headlines that could
explain a price move, so a phone review never counts as "there was news". If the AI finds no
reason in them, the page says "We don't know why it moved", and the move is not called
news-driven. `advice_in` in `fact_check.py` blocks advice and predictions in both languages.

**The test before launch** (`python -m ant_pipeline.past_moves`, needs both AI keys) writes about
19 real past moves in `evals/past_moves.json` and compares the reason with the known one. With
headlines that do not explain the move, the right answer is "we don't know". It must pass
before launch and before a prompt or model changes.

**SEC filings** (`ant_pipeline/sources/sec.py`) are free and official. The stock page explains each one
with a fixed text per form and 8-K item, so no AI is involved. `filing_headlines` offers the
same filings to the AI writer as evidence, except routine paperwork such as vote results. If
the news or the filings could not be read, an explanation may still use what was read, but a
text that says there was no news is held back, and later runs try again.

**Company health** (`ant_pipeline/sources/sec_facts.py`, piece `stockHealth`) grades three numbers from
the newest report with fixed limits, the same for every company (`health` in `signals.py` and
`analysis.ts`). No AI and no prices are involved.

| | Calculated as | Strong | OK |
|---|---|---|---|
| Revenue growth | Last 12 months against the 12 before | 10% or more | 0% or more |
| Operating margin | Operating income / revenue, last 12 months | 15% or more | 5% or more |
| Debt to equity | Loans and bonds / equity, on the report's last day | 0.5 or less | 1.5 or less |

Twelve months are this year so far, plus last year, minus the same months of last year. If a report
has no line for debt, everything the company owes is shown instead, and says so, but only when even
that is 0.5 of equity or less. Otherwise the stock is listed as failed on `/status`.
When adding a stock, compare its first result with the company's own results by hand.

Some stocks have no grade on purpose (`no_health` in `coverage.py`), and the page says why: banks,
insurers and brokers, companies that report no operating profit, and new listings. A new listing is
tried on every run, and gets its grade and its prices as soon as there is enough history.

**Reader reports** are the one thing a visitor can write: `POST /api/reports` adds one row to
`explanation_reports`. The public key can insert there but not read, one device counts once per
explanation, and a daily limit stops floods. It never calls an AI.

**The weekly check** (`ant_pipeline/accuracy.py`, run daily by `accuracy.yml`):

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

The switch is one choice for the whole site, saved on the device; Easy is the default. Both
versions are in every page and CSS hides one (`easy:` and `adv:` in `globals.css`), so pages stay
static and it needs no extra data or AI call.

Easy also changes the page around the AI text: everyday labels instead of trading terms, a line
chart instead of candles and volume, and no 200-day average, P/E, RSI, short interest or signal
list. Those are in Advanced.

## Visitors and crashes

One small count per visitor per day, and a report when a page breaks. Only totals are saved, on the
real site only. See [VISITORS.md](VISITORS.md).

## Cost

Rough monthly picture. **Prices change; check each provider's pricing page before launch.**

| Item | Prototype (Phases 1-3) | After launch (Phase 4+) | Grows with visitors? |
|---|---|---|---|
| GitHub Actions cron | Free | Free | No |
| Gemini Flash / Vercel AI Gateway | Free tier | Free tier or a few dollars | **No** (runs on a schedule) |
| Official agencies, GDELT | Free | Free | No |
| Twelve Data (prices) | Free for private testing | $0 while we launch without prices; then **from $149/month** (Venture; $124 paid yearly) | No |
| Supabase | Free tier | Free, Pro (~$25) once data grows | Barely (pages are cached, so it is read once per refresh; each visitor adds one tiny count a day) |
| Vercel | Hobby (free) | **Pro (~$20)**, required for anything commercial such as ads | **Yes, slowly:** bandwidth. Pro includes a large monthly transfer allowance; beyond it you pay per GB. |

**Do I pay more when 1,000 or 100,000 people visit?** Not for AI, data or the
database, because visitors only read cached results. The one thing that grows is
web bandwidth on Vercel. Keeping pages light (no heavy images, charts drawn in
the browser) keeps that low, and ad revenue grows with the same traffic.

## Data accuracy

Trust is the product, so every number and every "why" must be checkable. The rules:

| Area | What we do | Why |
|---|---|---|
| Prices | Use split/dividend-adjusted daily closes. Hold a stock when a day is missing, prices are impossible or it moved more than 35% until a person allows it. A second licensed source to compare with is not affordable yet. | A bad split adjustment shows a fake -75% "crash". |
| Context | Store daily moves of the S&P 500, Nasdaq and the stock's sector ETF (XLK, XLY, ...). | "Market-wide" vs "only this stock" becomes a measurement, not an AI guess. |
| Events | Earnings dates: not connected yet (needs a source we may use publicly). | An earnings-day move is labeled as such even if headlines are slow. |
| Company health | From the SEC's data of each quarterly and yearly report, with the last day it covers and a link. Unclear numbers are refused and the last good report stays. | Companies name the same number differently, and a wrong one would misjudge a company. |
| P/E | Not connected yet: needs licensed prices. | The value check depends on it. |
| Short interest | FINRA twice-monthly data, always shown with its "as of" date. | It is never real-time; saying so avoids false precision. |
| News | Keep only headlines where the ticker is the subject (title or first sentence), dedupe near-identical stories, keep source, URL and timestamp. Only news from the 24h before the move counts. | Irrelevant or late news is the main cause of wrong "why" answers. |
| AI | Temperature 0. Prompt contains the numbers and numbered headlines; each driver must cite a headline ID. A rule check after validation rejects drivers that contradict the numbers (e.g. "heavy volume" when volume < 1x, "market-wide" when the index moved < 0.3%). No headline = "no clear news". | Grounding plus a numeric sanity check catches most made-up reasons. |
| Move type | Chosen by rules (`analysis.ts`, moving to Python), not by the AI, so the badge is reproducible. The AI only writes the words. | Same inputs always give the same label. |
| Freshness | Every row stores `as_of`; the UI shows "updated X ago" and a stale warning after 100h (a long weekend is 96h). `/status` shows late data and past problems. | Old data shown as new is worse than no data. |
| Feedback | "This explanation looks wrong" writes to a Supabase table; reports are reviewed weekly with 20 random spot-checks, and the result is public on `/accuracy`. | Measures whether the rules above work. |

## Security

- API keys live only in GitHub Actions Secrets and Vercel env vars, never in the repo. See `.env.example` for the list.
- The pipeline writes with Supabase's secret key (server only).
- Packages are locked to exact versions and checked for fakes and malware on every pull request and every day; see [PACKAGES.md](PACKAGES.md).
- The web app reads with the publishable key, on the server, and row-level security makes market tables read-only and user tables visible only to their owner (`supabase/migrations/`).

## Database changes

Supabase's GitHub integration (free plan) runs every new file in `supabase/migrations/` on the real
database after a merge to `main`. It needs no key in GitHub. Its history of finished files is the
table `supabase_migrations.schema_migrations`.

Rules for a new file:

- Name it `YYYYMMDDHHMMSS_short_name.sql`, newer than the last one. Never edit, rename or delete a
  file that is on `main`; fix it with a new file. `supabase/ci/check_migrations.sh` checks this.
- One file is one transaction, so a failed file changes nothing. No `begin`/`commit`, and nothing
  that cannot run in a transaction, such as `create index concurrently`.
- The website deploys at the same time, not after. Add first; remove a column or table only in a
  later PR, when no code uses it.
- The free plan has no backups. A PR whose SQL deletes or rewrites data must say so at the top.
- Do not change tables by hand in the dashboard: the files would no longer match the database.

If a file fails after a merge, the database stays as it was. A file that never finished may be
fixed, but CI refuses edits to files on `main`, so agree on that PR with the owner first.

Setup, once (the first five files were pasted by hand, so Supabase does not know they ran):

1. Run `supabase/setup/mark_first_five.sql` in the SQL Editor. It changes nothing and names the
   file if one of the five is missing; otherwise it lists all five as `done`.
2. GitHub, ruleset "Protect Main": require a pull request (0 approvals), the three CI checks
   and "Package safety".
   Without this, any push to `main` could change the real database.
3. Supabase, Project Settings > Integrations > GitHub: this repository, working directory `.`,
   production branch `main`, "Deploy to production" on, branching off (it costs money).

There is no `supabase/config.toml` on purpose: sign-in and email settings stay in the dashboard.

## Repo layout

```
apps/web/            Next.js + TypeScript + Tailwind (web app)
pipeline/            Python package: sources, jobs (run.py), rules, AI writer and fact check
supabase/migrations/ SQL schema, applied in filename order
supabase/ci/         CI-only stub so migrations can be tested on plain Postgres, and checks
supabase/setup/      One-time script to run by hand before connecting GitHub
docs/                This file
ROADMAP.md           The agreed scope checklist + change log
```
