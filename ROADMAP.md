# Roadmap

This is the agreed scope. **We only build what is on this list.** To add, drop or
change something, edit this file in the same PR and add a line to the
[change log](#change-log) with the date and the reason.

**Positioning:** "Stop staring at charts. See the big picture." A guide for beginner
("ant") investors who find Investing.com and TradingView too complex. Long-term first
(delayed data is fine), with plain-language "why" and "what kind of move" for every big day.

**Guardrail:** we explain what happened and why. We never publish buy/sell signals,
price targets, predictions or "copy this investor" picks (that is regulated
investment advice in most countries).

## Phase 1: Foundation
- [x] Monorepo: `apps/web` (Next.js + TS + Tailwind), `pipeline/` (Python), `supabase/` (SQL), `docs/`
- [x] Web skeleton: Easy/Advanced toggle with sample cards, macro panel placeholders, "not financial advice" disclaimer
- [x] Pipeline skeleton: Pydantic schemas for AI output, change detection, batching, with tests
- [x] Supabase schema: tickers, price_snapshots, ai_summaries, macro_indicators, econ_calendar, users, subscriptions (with row-level security)
- [x] CI on every PR: web lint/typecheck/build, pipeline ruff/mypy/pytest, migrations applied to Postgres
- [x] README, `docs/ARCHITECTURE.md`, this roadmap, `.env.example`
- [x] **You:** turn on branch protection for `main` (requiring the CI checks is still to do, see Phase 2)
- [x] **You:** connect the repo to Vercel for preview deploys (root directory `apps/web`)

## Phase 2: Pipeline
- [x] Content map (`apps/web/src/content/map.json`): one list of everything that changes over time, where it shows, who makes it (data, rules or AI) and how often; daily text moved out of the language files (still sample data)
- [x] One switch, `DATA_MODE`: `sample` (made-up data with a banner) or `live` (real data from Supabase), sharing the same map, data shapes and pages
- [x] AI writer with a fact check before publishing: our own rules, then a second AI from another company; text that fails is rewritten, then held back and logged
- [x] GitHub Actions schedule: once after the US close plus two retries for what failed (`update-data.yml`, off until `LIVE_JOBS` is on)
- [x] Real data jobs for the first 10 US stocks (TSLA, NVDA, AAPL, MSFT, AMZN, GOOGL, META, AVGO, PLTR, AMD): prices (Twelve Data), headlines (GDELT), economic numbers (official agencies). Tested without keys only
- [x] 30 stocks instead of 10: the 20 most valuable US companies and ten others beginners follow (list in `coverage.py`)
- [x] Public data status page (`/status`): last update per job, what is late or missing now, problems in the last 90 days
- [ ] First run with real keys, compared by hand with another site
- [x] Own market mood score ("Ant Mood Meter") and an economic calendar from sources we may show publicly
- [x] Daily price history (OHLCV candles) per ticker, a bit over three years, for long-term charts
- [ ] Keep every day's "why it moved" summary as history, so big-move days can be marked on the chart
- [ ] Change detection wired to real data (only re-analyze movers and new news)
- [x] Database changes run by themselves after a merge (Supabase's GitHub integration, free): a check-and-mark script for the five files pasted by hand, and a CI check that finished files never change
- [ ] **You:** run that script, require the CI and package checks on `main`, then connect GitHub in Supabase (`docs/ARCHITECTURE.md`, "Database changes")
- [x] Move check-up signals computed in the pipeline (`signals.py`): volume vs 20-day average, 200-day trend, RSI, whole-market move
- [ ] AI writes each summary in all site languages (en, ko) in the same batch call, stored per language
- [ ] Batches of ~20 tickers processed in the cron job, each with retries; failed batches logged and alerted, never block the rest
- [ ] AI: Gemini Flash batched, gpt-oss-120b through Vercel AI Gateway as checker and fallback; Pydantic validation + sanity rules
- [ ] Grounded summaries: the fetched headlines go into the prompt, every driver must cite one of them, and a ticker with no matching news gets "no clear news" instead of a guess
- [ ] Data accuracy (see `docs/ARCHITECTURE.md`, "Data accuracy"):
  - [ ] Split/dividend-adjusted prices; cross-check the close against a second source, hold the run on >0.5% disagreement
  - [ ] Sector ETF and index moves per day, so "market-wide" vs "this stock only" is measured, not guessed
  - [ ] Earnings calendar (Finnhub) so earnings days are labeled as such
  - [x] Company health (revenue growth, operating margin, debt to equity) from the SEC's free data (`sources/sec_facts.py`), shown with its report date
  - [ ] P/E and 5-year P/E average for the value check; needs licensed prices
  - [ ] Short interest from FINRA (twice-monthly), shown with its "as of" date
  - [x] News relevance filter and dedupe (ticker must be the subject, not a mention); keep source + URL + time per headline
  - [ ] AI at temperature 0, cites headline IDs; a second rule check rejects drivers that contradict the numbers (e.g. "on heavy volume" when volume < 1x)
  - [x] Tools for the weekly human spot-check of 20 random explanations and its score (`python -m ant_pipeline.accuracy`)
  - [x] Say first whether the whole market moved or just this stock, and say "We don't know why" when nothing explains it
  - [x] Headlines from GDELT's public files, and only those that can explain a price move
  - [x] Accuracy test on 19 real past moves (`python -m ant_pipeline.past_moves`)
  - [ ] Run that test with real AI keys and pass it before launch
  - [x] SEC filings as free, official evidence (`sources/sec.py`)
  - [x] Both run on the schedule (`update-data.yml`, `accuracy.yml`), and the AI writer gets filings together with the news
- [ ] Write results to Supabase; Sentry alerts, including an alert when data is older than expected
- [ ] **You:** create Supabase, Google AI Studio, Vercel AI Gateway and Twelve Data (free plan) accounts and add keys to GitHub Secrets

## Phase 3: Web UI
- [x] UI makeover (pulled forward, built on sample data first): dark trading-style theme, compact stock cards with sparklines, "Delayed · updated X min ago" labels
- [x] Stock detail page: long-term daily candle chart (TradingView Lightweight Charts, with its attribution) and **"why it moved" markers** on big-move days
- [x] Languages: English and Korean (`/en`, `/ko`, auto-picked from the browser), UI text in dictionaries, no runtime machine translation
- [x] Themes (match device, light, dark, Ant hill) and up/down colors (green up, red down in both languages; the reader can switch to red up)
- [x] Mobile-first layout with a bottom tab bar (same structure the Expo app will use)
- [x] "Big picture" card: long-term trend as weather (sunny/cloudy/rainy), distance from the 200-day average, 52-week range
- [x] "Today's move check-up": what kind of move (news, short covering, bounce, uptrend buying, market-wide, low volume, profit-taking) and the signals behind it
- [x] "Ant school" glossary page
- [ ] Easy/Advanced views on real data (read from Supabase, cached pages)
- [x] Sources & evidence under every explanation ("Why we think so"): headline, the numbers used, why we chose the move type, freshness (sample data; links and "report a wrong explanation" come with real data)
- [x] A truly easy Easy mode: one switch for the whole site, everyday words, a line chart, and no trading terms (P/E, RSI, 200-day average); shorter phone home page and calmer stock pages
- [x] "This explanation looks wrong" button, saved in Supabase (opens in live mode)
- [x] Confidence label on every explanation: company confirmed, from the news, or reason unclear; decided by our rules from the source, never by the AI
- [x] Accuracy report (`/accuracy`): a weekly check by a person of up to 20 random explanations, with every correction listed
- [x] SEC filings in plain words on the stock page (fixed text per form and 8-K item, link to the original)
- [x] Stock pages answer "Why is X stock up / down today?" for search engines, 10 stocks to start; sample mode is hidden from search
- [x] Fast and easy to find: page text in the first HTML, one "stock market today" page (`/stock-market-today`), titles, link pictures and a page list for search engines, with a check in CI
- [x] No text inside components: ESLint checks that it lives in the English and Korean dictionaries
- [x] Ticker search (header box on desktop, `/search` on mobile)
- [x] Design pass from `docs/DESIGN_BRIEF.md`: one icon set (lucide), simpler home, loading/error/stale states, logo, AA contrast, bigger chart markers
- [x] **My index**: build your own mini S&P 500 (equal weight), compare with the S&P 500, monthly-buying (DCA) simulator; free up to 5 stocks, saved on the device until sign-in
- [x] Value check (price vs its own history and P/E) and company health (growth, margin, debt) on the stock page; company health uses real SEC reports, the value check waits for prices
- [x] "Calm weather report" redesign (light-first palette, Noto Sans KR + Space Grotesk, self-hosted): market weather hero, 3 home indices (S&P 500, Nasdaq, USD/KRW), movers with long-term weather and sources instead of sparklines, ticker tape removed
- [x] Big moves page (`/big-moves`): what happened, distance from the peak, past S&P 500 drops and recovery times, questions to ask, your own reasons; on big days the home page shows a banner instead of a separate tab
- [x] Big picture archive (`/big-picture`): this week day by day, last week, month by month, year by year (sample data except past yearly returns)
- [x] Big numbers page (`/numbers`): every macro number by category, star up to 4 to show on home (saved on the device)
- [x] Calendar event pages (`/calendar/[event]`): next date, the last result against the one before, and a link to the official release (no "market expects" number: no free source may be shown publicly)
- [x] US service standard in both languages: green up and red down, search by English or Korean name
- [x] Dollars only in both languages (won returns dropped), and S&P 500 / Nasdaq / Dow on home instead of USD/KRW
- [x] Times in the reader's own time zone with New York time next to it
- [x] "How we decide the weather" page (`/weather`), linked from every weather label
- [x] My stocks (`/my`): weather first, returns in won for Korean readers, "why I bought" journal per stock (saved on the device)
- [x] Sign-up flow on the device (`/start`): pick from the most-held US stocks, write why you bought, done (no account yet)
- [x] Ant Pro plan page (`/pro`), marked "coming soon" (payments stay in Phase 4)
- [x] Supabase Auth (sign-in by emailed code, no passwords): diary, rules, streak and My index sync across devices; export and delete your data; works without an account too
- [x] Investing diary (`/diary`): why I bought, sold, held or changed my plan, mood, my rules, look back on plans after a month, track record of decisions (not returns)
- [x] Streak (`/streak`): market days in a row for reading a "why" or writing, never for trading; shared streak with friends by invite link
- [x] Year-end recap card (`/recap`) made on the device from the diary, shared as an image without amounts
- [x] Privacy page (`/privacy`)
- [ ] **You:** create the Supabase project and turn accounts on (`docs/ACCOUNTS.md`)
- [x] "Ant playground" (`/play`): two just-for-fun quizzes, "How ant are you?" (12 habits → ant percentage, whale to pure ant) and "What kind of investor are you?" (12 questions → one of 16 ant characters with strengths and weaknesses); one question per screen on phones, share button, answers saved on the device
- [x] "Today's why?" (`/play/why`): one real, sourced price move a day, four reasons, three tries with clues, and a spoiler-free share text; 60 checked events so far, enough until late February 2027
- [ ] Fresh "Today's why?" questions drafted from the day's biggest real move (needs the Phase 2 news fetchers; each one checked against its source before it is shown)
- [x] "Ant match" (`/play/match`): compare your ant type and ant percentage with a friend's through a link, no account needed
- [x] "Then vs now" (`/then-vs-now`, first chart on home): overlapping lines from the same 0% start for wars, first Fed rate hikes and cuts, presidents and recessions (all US stocks from the Fed, oil from BLS), and for the S&P 500, Nasdaq-100 and sectors (monthly returns funds report to the SEC, since mid-2019). Each shows how the economy differed and which past start looked most similar
- [x] "Has this happened before?": the economy news links to the comparison that fits its headlines, by our own word rules
- [x] "How is this company different?" on every stock page with report numbers: bars next to similar companies for sales growth, profit and debt, the biggest difference first (`src/lib/peers.ts`, rules only)
- [x] A brief for every AI-written section (`brief` in `map.json`): the question it must answer, read by the AI writer with each request
- [x] Side panel: Ant Mood Meter, macro, economic calendar
- [x] Terms of Service and a copyright notice in English and Korean (`/terms`), with the "not financial advice" rules
- [ ] **You:** have a lawyer read the terms before taking money (`docs/LEGAL.md`)

## Phase 4: Launch
- [x] Launch version without stock prices (`SHOW_PRICES=off`): news in plain words, headlines, company filings, economic numbers, quizzes and lessons
- [ ] **Later, when there is money for it:** turn prices on. Buy Twelve Data Venture (from $149/month, $124 paid yearly), then switch on prices, charts, weather and "why it moved" (steps in `docs/ARCHITECTURE.md`, "Launching without prices")
- [x] See whether visitors come back and whether pages break in their browser, free and without ids (`docs/VISITORS.md`)
- [ ] **You:** turn that counting on for the real site (`docs/VISITORS.md`, "Turning it on")
- [x] Name and domain: Antvestor, `antvestor.com`
- [ ] Vercel Pro (its free plan is for non-commercial sites, so needed before ads or payments)
- [ ] **You:** after real data is on, add the site to Google Search Console and Bing Webmaster Tools and send them `/sitemap.xml`
- [ ] Google AdSense on the free tier
- [x] One-minute morning email in English and Korean, built from published content (no per-user AI calls), with unsubscribe; off until real data is live
- [ ] **You:** Resend account (with `antvestor.com`) and a postal address, then switch the morning email on (`docs/ACCOUNTS.md`)
- [ ] Review the privacy page before ads: ad networks collect data, and the page now says we share none
- [ ] **Ant Pro**, Stripe ~$5.99/month: full "why it moved" history (free = last 30 days), unlimited My index stocks, instant big-move alerts, no ads

## Phase 5: Mobile
- [ ] Expo app reading the same data
- [ ] AdMob, in-app subscription
- [ ] App Store / Play Store submission

## Phase 6: Growth
- [ ] "Ants vs Whales" (Pro): insider trades (SEC Form 4) and big-fund holdings (13F) explained simply
- [ ] Earnings explained (Pro): plain-words preview before and recap after each earnings report
- [x] Shorts maker (pulled forward): a 30-second vertical video from any "Today's why?" question, in English or Korean, made by hand from GitHub Actions
- [ ] Shorts: voice-over and automatic YouTube upload
- [ ] Add Upstash Redis cache / QStash queue only if Supabase reads or run times become a problem

## Change log
- 2026-12-30: The second AI (fact checker) moved from Groq to Vercel AI Gateway, because Dongmin cannot sign in to Groq. Same model (gpt-oss-120b), and it is in the gateway's free tier ($5 of use a month). Added a workflow that runs both AI tests by hand.
- 2026-12-30: Made pages faster and easier to find (Dongmin asked for pages built around what people search). Added one "stock market today" page, because "why is the stock market down today" is searched far more than any single stock question; it does not say up or down until we have licensed prices. Fixed four sample pages that search engines were allowed to list. The app name now lives in one file, since it may change.
- 2026-12-29: Built the economic calendar and the Ant Mood Meter without paid data, and connected the economic numbers to the agencies that make them. The mood meter now uses the Financial Stress Index of the US Treasury's research office instead of VIX, momentum and rising stocks, which need a licence; its steps run from "very nervous" to "very calm", because low stress is not the same as overexcitement. The calendar covers six reports (inflation, jobs, Fed, retail sales, GDP, spending). "Market expects", the market's reaction and consumer sentiment were dropped: no free source may be shown publicly.
- 2026-12-30: The app is now called Antvestor (Korean: 개미베스터), with the address `antvestor.com`. Dongmin wanted a .com, `antinvestor.com` was taken, and this name keeps the ant.
- 2026-12-30: When Google's newest free Gemini model is overloaded, the writer now moves on to the next free one (3.8 Flash, 3.6 Flash, 3.5 Flash-Lite). The first real test got only "busy" answers from the newest one.
- 2026-12-30: The AI step stops after ten minutes and leaves the rest to the next run, because all free Gemini models can be overloaded at once and the job has 30 minutes. Amounts are now compared by value in both languages, so 200억 is right for $20 billion and 20억 is caught.
- 2026-12-30: Grew from 10 to 30 stocks (Dongmin asked for at least the top 20 plus names like SpaceX, Palantir and IonQ): the 20 most valuable US companies on 2026-12-28 and ten others beginners follow. TSMC, SK hynix and ASML are left out because foreign companies file other forms with the SEC. Banks, insurers and brokers, companies that report no operating profit, and new listings get a sentence instead of a health grade. The news rules now also accept launches and big deals, and the home page lists companies without clear news in one short block.
- 2026-12-30: Added our own count of returning visitors and of pages that break (Dongmin wants people first, and Pro features and payments after). Vercel's free analytics forgets visitors after 24 hours, so it cannot show who comes back. We keep only totals in Supabase; no new service, package or cost.
- 2026-12-29: Company health now comes from the SEC's free, official data instead of FMP, whose licence does not allow public display (Dongmin asked for more roadmap work that needs no new accounts). It needs no prices, so it is on the launch version. Profit is operating profit, because net profit swings with gains on investments. The value check became its own piece, because P/E needs a price.
- 2026-12-29: Economic numbers no longer come from FRED. Its full terms forbid saving its numbers in a database, also government-made ones. The numbers job is off until it reads from the agencies themselves, so the first real run can test everything else.
- 2026-12-29: Added package safety (Dongmin asked for high security against fake packages aimed at AI tools): exact versions with fingerprints everywhere, no code runs during installs, a 7-day wait for new versions, an approved list, and a daily check against known malware. The jobs that hold our secret keys used to install whatever Python version was newest that day; now they install only checked versions.
- 2026-12-29: News per company is now chosen by stricter rules (`company_news.py`). On the first real run Amazon's top story was a bidet maker that sells there. A title must be about the company itself and its business, or the page says there is no clear news. Added ten news sites.
- 2026-12-29: New database files run by themselves after a merge (Dongmin asked if every SQL change must be run by hand). Supabase's own GitHub connection was chosen over a GitHub Actions job because it needs no database password or access token in GitHub. Found on the way: the "Protect Main" rule only stops deleting and force-pushing, so requiring the CI checks is still to do.
- 2026-12-28: Made the app easier for beginners (Dongmin asked for more that can be done without new accounts). Our own review found that Easy only changed one list and still showed the 200-day average, P/E and RSI, and that the phone home page was about 7 screens long. Reasons for today's moves now come right after the market on the home page.
- 2027-01-01: Added a comparison with similar companies to the stock pages (Dongmin asked for graphs, and for the app to choose which comparison matters). On Dec 31 only 5 of 30 companies had news, so most stock pages had little to say; company reports work every day. Our rules choose, not the AI, so the choice can be tested. Also fixed the economy news linking to wars because of one headline far down the list.
- 2026-12-31: The Terms are no longer a draft (Dongmin asked for final terms and a copyright notice). Dongmin owns the site personally, under California law, until there is a company.
- 2026-12-28: Launch check of the whole app, asked for by Dongmin. Added the Terms draft, with the planned disclaimer page folded into it, and fixed what the check found: prices could be read straight from the database, a removed friend could return, and sign-in history outlived a deleted account.
- 2026-12-28: Launch free, without stock prices (Dongmin's decision). Showing prices, or anything calculated from them, costs from $149 a month, and there are no paying readers yet. One switch hides them, and the pages lead with news, filings and the economy instead. The paid plan is kept in Phase 4 for later. The won-dollar rate now comes from the Fed, which is free to show.
- 2026-12-28: Made "why it moved" stronger (Dongmin asked for better news, a stricter fact check and no advice). News now comes from GDELT's public files, because its search API blocks shared cloud addresses. Google Search grounding was not used: its results may not be cached or shown to other readers.
- 2026-12-28: Made the "why" checkable (Dongmin picked these ideas): confidence labels, reader reports, a public accuracy report, SEC filings and search pages. Other apps already explain moves for free; showing how sure we are and publishing our mistakes is what sets us apart. SEC data is free, which also fits a small launch budget. The first 10 stocks are Tesla, Nvidia, Apple, Microsoft, Amazon, Meta, Alphabet, Broadcom, Palantir and AMD.
- 2026-12-31: Computer pages use the whole window again (Dongmin asked for the earlier full-screen look). The 12-14 redesign had cut the width from 1280 to 1152 px, and the pages without prices added long single columns, down to 896 px on stock pages. The pages without prices now follow Dongmin's design canvas too: a wide split card on top (market mood in one big word on the home page, company health on stock pages, a count of who made the news on My stocks), a row of number tiles, numbered stories, and stocks as a table. The mood uses the official stress index we already had; weather, indices and charts still wait for stock prices.
- 2026-12-28: The app is a US service, in English and Korean (Dongmin's decision). Korean readers are in the US too, so Korean no longer flips colors to red-up. Won returns are gone and USD/KRW moved off the home page (it stays on `/numbers`). A day with company news is no longer labeled "ordinary move, no big news".
- 2026-12-14: Roadmap created (Phase 1 PR).
- 2026-12-14: Design review before Phase 2.
  - Dropped Upstash QStash and Redis from Phases 2-3: ~25 batches per run fit in one cron job with retries, and pages are cached so Supabase is read once per refresh, not per visitor. Fewer services and keys. Re-add in Phase 6 only if needed.
  - Moved the licensed market-data switch from Phase 6 to Phase 4: yfinance's terms do not allow commercial use, and ads make the site commercial.
  - Added grounded summaries: validation checks the shape of AI output, not its truth, and a wrong "why it moved" is the biggest trust risk.
  - Added a stale-data alert and "updated X min ago": GitHub Actions cron can run late or skip runs.
  - Renamed our Fear & Greed score to "Ant Mood Meter": "Fear & Greed Index" is CNN's brand name.
  - Marked the Phase 1 branch protection and Vercel items done.
- 2026-12-14: Product direction for paid users.
  - Compete on "why", not on live data: daily candles and delayed prices are enough for long-term investors and keep data cheap and cacheable.
  - Added long-term charts with "why it moved" markers (main hook; full history is Pro), daily price history in the pipeline, and the UI makeover, pulled forward so the site looks like a real product before real data arrives.
  - Added watchlist (Phase 3, so sign-in moves from Phase 4 to 3) and the morning brief (Phase 4) for daily retention.
  - Replaced the ad-free plan with the Ant Pro bundle: ad-free alone rarely converts.
  - Added Ants vs Whales and Earnings explained to Phase 6 (new data sources).
  - Added the no-signals guardrail.
- 2026-12-14: Beginner-guide positioning, languages, themes.
  - Slogan and positioning: long-term "big picture" for beginners, the niche that complex tools leave open; fits our delayed data.
  - Added the move check-up (what kind of move: short covering, volume-backed, market-wide, etc.), trend-as-weather and the Ant school glossary. Signals are rule-based, so they cost nothing per visitor; the pipeline computes them in Phase 2.
  - Added en/ko/zh/hi: UI text in dictionary files (fast, no runtime translation); AI summaries generated per language in the pipeline batch, so cost grows with languages, not visitors.
  - Added themes and per-language up/down colors; mobile-first layout for the later Expo app.
- 2026-12-14: Added sources & evidence (trust is the product), ticker search and a design pass; wrote `docs/DESIGN_BRIEF.md` for design work.
- 2026-12-14: Redesign and long-term focus.
  - Languages cut to English and Korean; Chinese and Hindi removed until a native speaker can review them (cheaper AI runs too).
  - "My index" (build your own S&P 500, compare with the market, monthly-buying simulator) replaces the watchlist as the main personal feature: our motto is buying good companies steadily at fair prices, and an index makes that simple for beginners. Free up to 5 stocks, Pro unlimited.
  - Added value check and company health; they need fundamentals (FMP) in the pipeline.
  - Added data-accuracy work to Phase 2 so explanations can be trusted before launch.
  - Done: sources & evidence UI, ticker search, design pass (icons, simpler home, states, logo, contrast). Theme now follows the device by default.
- 2026-12-28: Diary, streaks, recap and morning email (Dongmin asked for all 14 growth ideas; these are 2, 6, 13 and 14).
  - Toss already shows why stocks moved for free, so our difference is the reader's own record of decisions. It is private: only the owner can read a diary.
  - Streaks count learning and writing, never buying or selling, so they cannot push anyone to trade. Weekends and market holidays do not break them.
  - Built for the US: 13+ for accounts, unsubscribe without sign-in and a postal address in every email (CAN-SPAM), download and delete your data.
  - Moved the morning email up from "later" to built-but-off, and sign-in to done; both wait for accounts only Dongmin can create. All of it fits free plans at first.
  - Diary, streak and email also work without stock prices, because we launch without a price licence first (Dongmin's decision). Answering "Today's why?" counts for the streak.
- 2026-12-22: Added the content map to Phase 2, before the first job.
  - Jobs need one agreed place that says what they may fill in, so updates never mean editing page text by hand, and the AI can only write the pieces marked `ai`.
  - Added the sample/live switch, so new screens can be built on sample data and real data can be turned on in one place. Live mode never falls back to sample data.
  - Added a second AI as fact checker: rules catch wrong numbers, but not a believable made-up reason, which is the biggest trust risk.
- 2026-12-28: Real data jobs and the status page (Dongmin asked for all ideas to be built; ideas 11 and 12).
  - yfinance, Finnhub and FMP replaced by Twelve Data and GDELT: the first three may not be shown on a public site without a separate deal. FRED stays, but only for series the government or the Fed owns.
  - One run after the close instead of every 30 minutes: we show closing prices, and it fits the free plan for testing.
  - Indexes are shown through funds (SPY, QQQ, DIA, IWM) and named as such, because index levels need their own licence.
  - The licence is needed when the public sees prices, not only when ads start, so the site must stay on sample data or go without prices until then.
  - Added `/status`, so readers can see when data is late instead of trusting old numbers.
  - No words inside components: a lint rule enforces the dictionaries, and words are saved in both languages or not at all.
- 2026-12-16: "Calm weather report" redesign from the Claude Design canvas.
  - Replaced the dark trading-style look with a calm light-first design (dark and Ant hill themes kept). Fonts are now self-hosted from npm, so builds no longer need Google Fonts.
  - Removed the scrolling index tape and the home sparklines: they invite daily chart watching, the opposite of our slogan. The home shows three indices; the rest moved to `/numbers`.
  - Added big moves, the big-picture archive, the numbers page, calendar event pages, the weather rules page, local times and won returns: users said the schedule, numbers and "this week" blocks should connect and go deeper one tap away, while the home page stays simple.
  - Added the investing journal and the device-only sign-up flow: writing down why you bought, and seeing it again on big-move days, is the main reason to come back (retention before sign-in exists).
  - Added the Ant Pro plan page as a "coming soon" page; Stripe and the actual Pro features stay in Phase 4.
  - Weather keeps the three levels in `lib/analysis.ts` (sunny / cloudy / rainy); a finer scale can come with real data.
- 2026-12-22: Added the "Ant playground" quizzes to Phase 3 (Dongmin's request): a light, shareable way in for beginners, and the results point to Ant school and the investing journal. Rule-based, so no AI cost. The results describe habits only and never suggest what to buy (guardrail). We keep the Korean word "ant" in English and explain it on the page. Both quizzes show one question per screen that moves on by itself, so they are easy to do with one thumb.
- 2026-12-31: Added "Then vs now" charts (Dongmin: the app was all text, and people like comparing with the past). S&P 500 and Nasdaq index levels need a licence, so stocks come from the Federal Reserve's quarterly Financial Accounts, which are public domain. Dongmin also asked for the most important factors to compare, not only the examples, and for each section to tell the AI what to write. This is history, not daily chart watching, so it fits the slogan.
- 2026-12-28: Added "Today's why?", "Ant match" and the shorts maker (Dongmin's request) to bring people in and give them a reason to share.
  - The daily question uses past events checked against news reports, so it needs no price-data license and no AI, and never shows made-up news. Fresh daily questions wait for the real news fetchers.
  - The shorts maker moved forward from Phase 6 because it only needs the quiz questions. Voice-over and uploading stay in Phase 6: uploading publishes in public and needs a YouTube key.
