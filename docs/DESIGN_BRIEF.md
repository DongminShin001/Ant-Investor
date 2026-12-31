# Antvestor: design brief

Everything a designer (or an AI design tool) needs to design the Antvestor UI.
It covers what the app does, what each screen shows, what data exists, the rules,
and what is weak today. The source of truth for scope is `ROADMAP.md`.

---

## 1. The product in one minute

- **What:** a website (later a phone app) that explains, in plain words, **why a stock
  went up or down** and **what kind of move it was**, for beginner investors.
- **Who:** everyday "ant" investors (개미). Mostly beginners. Many lose money because
  they react to daily noise. They find Investing.com and TradingView too complex.
- **Slogan:** "Stop staring at charts. See the big picture." (매일 차트 보지 마세요. 큰 흐름을 보세요.)
- **Promise:** in 5 seconds you know what happened to your stock and whether it matters.
- **Not:** a trading terminal, a real-time ticker, or a stock-picking service.
- **Business:** free tier with ads, plus **Ant Pro** (~$5.99/month).

### Design personality
Calm, trustworthy, friendly, a little playful (the ant mascot), never casino-like.
Think "a smart friend explaining the market", not "a Bloomberg terminal".
Beginners first: plain words, one idea per card, big readable numbers, no jargon
without an explanation one tap away.

---

## 2. Hard rules (design must respect these)

1. **No buy/sell advice.** Never show "Buy", "Sell", price targets, predictions,
   scores that read as recommendations, or "copy this investor". We describe what
   happened. Every analysis area carries: "Explains what happened. Not a buy or sell
   recommendation."
2. **Data is delayed, not real time.** Show "Delayed · updated X min ago" on every
   price area. No blinking tickers, no "LIVE" badges.
3. **Disclaimer** in the footer of every page (education/entertainment, not advice,
   AI can be wrong, delayed prices).
4. **Chart attribution:** charts use TradingView Lightweight Charts, which requires
   its small logo/attribution link. Do not copy TradingView's or Investing.com's
   branding or layouts.
5. **Our own names:** the market mood gauge is the **"Ant Mood Meter"**, never
   "Fear & Greed" (that is CNN's brand).
6. **Show sources.** Every AI explanation must show what it was based on (see §6).
7. **Sample data banner** stays at the top until real data is live.

---

## 3. Platforms and layout

- **Mobile first.** Most users will be on phones. Below 768px: compact top bar +
  **bottom tab bar** (Today, Learn, My stocks, Settings). Above: top navigation.
- **Phone app later (Expo / React Native, Phase 5)** uses the same screens and tab
  structure, so designs should translate to native: no hover-only interactions,
  tap targets ≥ 44px, safe-area padding at the bottom.
- **Desktop:** pages fill the window (up to 1920px), a wide split card on top, then main column + right side column (380px), stocks as a table in one card. The look to match is the design canvas (https://claude.ai/artifact/CGRmBKjBnrQN7QBoYwccYN), also on the pages without prices. Only long text, quizzes and small forms stay in a narrow column.

---

## 4. Languages and colors

- **Languages:** English and Korean (Chinese and Hindi are paused until a native
  speaker can review them). Design for text that is **30–40% longer** than English
  and for Korean line breaking (`word-break: keep-all`). Don't put text in images.
- **What gets translated:** fixed UI text (buttons, labels) lives in translation
  files. Live content (AI explanations, news) is written by the pipeline in each
  language. Numbers and dates are formatted per locale automatically.
- **Up/down colors follow the US convention in both languages:** green = up, red = down.
  - The user can switch to red = up, blue = down in Settings.
  - Warnings have their own `alert` color. Never encode meaning by color alone: always
    pair with ▲/▼ and a sign (+/−).
- **Themes:** Match device (default: light or dark from the OS), Light, Dark, Ant hill (warm dark).

### Current tokens (globals.css)

"Calm weather report" design (Dec 2026). Light is the main look; dark and Ant hill keep their own sets.

| Token | Light | Dark |
|---|---|---|
| background | #f3f5f7 | #0e1116 |
| panel | #ffffff | #171b22 |
| panel-2 | #eef1f4 | #1f242d |
| border | #e2e6eb | #2a303a |
| foreground | #12161c | #e9ecf0 |
| muted | #3b4450 | #b9c1cb |
| faint | #5b6573 | #8f99a6 |
| accent (text) | #7a5200 | #f2b705 |
| accent-bg (sun yellow) | #f2b705 | #f2b705 |
| soft / on-soft (chips) | #fff4d1 / #6b4700 | #3a2f10 / #f5cf5a |
| cream (journal, Pro rows) | #fff9e6 | #2a2412 |
| ink / on-ink (banner, Pro card) | #12161c / #e9ecf0 | #050608 / #e9ecf0 |

Up/down: light red #c42b25, blue #2160c4, green #067a67; dark red #f2554e, blue #5b9bff, green #2fb38f.
Fonts (self-hosted from npm): Noto Sans KR for text, Space Grotesk for numbers and tickers (`.num`).
Icons: lucide (one set, no emoji). Cards are rounded-3xl with a 1px border and no shadow.

---|---|---|
| background | #0b0e14 | #f4f5f7 |
| panel | #131823 | #ffffff |
| panel-2 | #1a2030 | #f0f2f5 |
| border | #232a3a | #e3e6eb |
| foreground | #e8ebf1 | #111827 |
| muted | #a3abbd | #4b5563 |
| faint | #7d869b | #646c7e |
| accent (ant amber text) | #f5b041 | #9a5c00 |
| accent-bg (buttons) | #f5b041 | #f5b041 (text on it: #1a1203) |

Up/down: dark red #f23645, blue #3d85ff, green #12a88f; light red #d01f2f, blue #1d5fd8,
green #067a67. All text tokens pass WCAG AA on panel. Ant hill keeps its own warm set.
Fonts: Inter (text), JetBrains Mono (numbers, tabular), system fonts for Korean.
Icons: lucide (one set, no emoji). Designers may propose a new palette/type scale as
long as every theme and both up/down conventions work.

---

## 5. Screens and everything on them

### 5.1 Global shell (every page)
- Sample-data banner (temporary).
- Logo 🐜 "Antvestor" + slogan (desktop).
- Navigation: Today · Learn · My stocks (Soon) · Settings.
- Language switcher, "Ant Pro" button.
- Index ticker tape: S&P 500, Nasdaq, Dow, Russell 2000, VIX, US 10Y, Gold, Oil (value + % change).
- Footer: disclaimer, chart attribution.
- **Missing today, needs design:** ticker **search** (most important missing piece),
  sign-in entry point (Phase 3).

### 5.2 Today (home)
| Block | Content | Data |
|---|---|---|
| Hero | Slogan as headline | static |
| Market weather | ☀️/⛅/🌧️ + "Long-term uptrend" + "S&P 500 above its 200-day average for 7 months" | computed from index history |
| Today in one sentence | One AI sentence about the whole market + "updated X min ago" | AI, per run |
| The big picture this week | 3 short takeaways | AI, weekly-ish |
| Why did it move today? | Mover cards sorted by size of move; Easy/Advanced toggle | per stock, see below |
| Ant Mood Meter | 0–100 gauge, label (Scared … Overexcited), one-line "how we calculate" | own calc from VIX, momentum, breadth |
| Big numbers to know | CPI, Fed rate, unemployment, 10Y yield, each with a one-line plain meaning | FRED |
| This week's calendar | Day, time (US Eastern), event, impact high/medium/low | Finnhub |
| Today's word | One glossary term + link to Learn | static |
| Ant Pro teaser | Pro benefits list | static |

**Mover card fields:** ticker, company name, price, today's % change, 30-day sparkline,
**move-type badge** (see §7), long-term **weather** badge, one-sentence "why"
(Easy) or paragraph (Advanced). Tap → stock page.

### 5.3 Stock page (`/stock/NVDA`)
| Block | Content |
|---|---|
| Header | Ticker, name, sector, weather badge, price, % change, "Delayed · X min ago" |
| Today in one sentence | AI sentence + move-type badge |
| The big picture | Weather + "uptrend for N months", distance from 200-day average (%), 1-year change, 52-week range bar with current position |
| Today's move check-up | Verdict badge + plain explanation, then 6 signal rows (each expandable with a glossary line): trading volume (×normal), news (yes/no), whole market move (%), long-term trend (above/below 200-day), heat/RSI (number + overheated/oversold/normal), short sellers (% of shares) |
| Chart | 3 years of daily candles + volume; ranges 1M/3M/6M/1Y/3Y; **markers on big-move days** (tap → highlights that day's explanation) |
| Why it moved (timeline) | Every big-move day, newest first: date, % change, move-type badge, explanation (Easy/Advanced). **Older than 30 days is locked for free users** (blurred + "Full history with Ant Pro") |
| **Needs design:** Sources & evidence | see §6 |
| **Needs design:** Add to My stocks | star button (needs sign-in) |
| **Needs design:** ad slot | free tier only |

### 5.4 Learn ("Ant school")
Glossary cards: term, one-line definition, "Ant tip". Current terms: big picture,
200-day average, trading volume, short covering, RSI, earnings, market-wide move,
profit-taking. Future: short lessons, "what to do when your stock drops 10%"-style
guides (education only, no advice).

### 5.5 Settings
Theme (3 swatches), up/down colors (Green up / Red up),
language. Saved on device now, synced to account after sign-in.

### 5.6 Coming screens (design ahead)
- **Sign-in / sign-up** (Supabase Auth: email + Google/Apple), Phase 3.
- **My index (built, sample data):** pick up to 5 stocks (Pro unlimited) to make
  your own equal-weight "mini S&P 500"; line chart vs the S&P 500 (1Y/3Y), holdings
  with weather + value badges, and a monthly-buying (DCA) simulator. Saved on the
  device until sign-in.
- **Ant Pro paywall / pricing page** (Stripe), Phase 4.
- **Morning brief email:** "3 of your 12 stocks moved, here's why" (Phase 4).
- **Big-move alert** (email/push): ticker, %, move type, one sentence, link.
- **Ants vs Whales** (Pro, Phase 6): insider trades (SEC Form 4) and big-fund
  holdings (13F) explained simply.
- **Earnings explained** (Pro, Phase 6): preview before, recap after.
- **Disclaimer / Terms of Service pages.**

---

## 6. Transparency: "based on what?" (new, needs design)

Trust is the product. Every explanation should show its evidence:

- **News used:** headline, source name, time, link (2–5 items). If none: "No clear news".
- **Numbers used:** volume vs 20-day average, whole-market move, 200-day average,
  RSI, short interest (with the date it was reported; short interest updates only
  twice a month).
- **How we decided the move type:** one line, e.g. "Short covering likely because
  short interest is 11% and volume was 3.4× normal with no news."
- **Freshness:** when data was fetched, which AI wrote it.
- **"Report a wrong explanation"** button (feedback loop).

Suggested pattern: a "Why we think so" expandable section under each explanation,
and a small "ⓘ Sources" chip on cards.

---

## 7. Move types (the core idea)

Each big-move day gets one label. Rule-based, never advice.

| Key | Label | Meaning |
|---|---|---|
| news | News-driven | Fresh news + heavy trading |
| shortCover | Short covering likely | Many bet on a fall; forced buying pushed it up; can fade |
| oversoldBounce | Bounce after a big drop | Bargain hunters after a fast fall; not a new uptrend |
| trendUp | Strong buying in an uptrend | Heavy volume in a long-term uptrend; healthy-looking rise |
| market | Moved with the market | Whole market moved the same way |
| lowVolume | Weak, low-volume move | Few shares traded; often doesn't last |
| profitTaking | Profit-taking | Selling after a hot run; usually temporary |
| normal | Ordinary move | Daily noise |

**Trend as weather:** ☀️ Sunny = long-term uptrend, ⛅ Cloudy = sideways,
🌧️ Rainy = downtrend (based on price vs 50/200-day averages).

Current icons are emoji; a proper icon set is wanted (see §10).

---

## 8. Data facts (what the UI can and can't show)

| Data | Source | Freshness |
|---|---|---|
| Prices, daily candles, volume | yfinance (prototype), FMP/Polygon before launch | updated every ~30 min in US market hours, delayed |
| News headlines | Finnhub | each pipeline run |
| Economic calendar | Finnhub | daily |
| Macro numbers (CPI, rates, jobs, yields) | FRED | when published (monthly/daily) |
| Short interest | FINRA / yfinance | twice a month |
| AI explanations | Gemini (Vercel AI Gateway fallback) | only when a stock moved ≥2%, had a volume spike or new news, or is >24h old |
| Move type, weather, check-up | our own rules | each run |

No intraday charts, no order book, no real-time quotes. US stocks only for now.
Explanations can be missing for quiet stocks (show "No big move today").

---

## 9. States every component needs

Loading (skeleton), empty (no movers / no news / empty My index), stale data
(older than expected → warning), error, locked (Pro), sample data, signed-out vs
signed-in, free vs Pro, long Korean text, very large and very small numbers,
negative/positive/zero change.

---

## 10. Honest assessment of the current UI (what to improve)

> Update 2026-12-14: the redesign PR addressed every point below (lucide icons, a
> simpler home, search, My index onboarding, type scale, AA contrast, loading/error/
> stale states, logo, larger chart markers, "Why we think so" evidence). Kept for
> history.

Good: consistent tokens, three themes, mobile tab bar, clear "why" text, chart markers.

Weak:
- **Emoji icons** look inconsistent across phones and a bit cheap → use one icon set.
- **Home is too dense** for beginners: 5 side panels + hero + cards. Needs a clearer
  priority (what do I look at first?).
- **No search**, no onboarding ("pick 3 stocks you own").
- Typography hierarchy is flat; numbers and labels compete.
- `faint` text may fail contrast in dark themes (target WCAG AA).
- Chart markers are small on phones; timeline and chart sit far apart on mobile.
- No designed loading/empty/error states.
- No sources/evidence UI yet (§6).
- Brand: the ant identity is only an emoji; no logo, illustration or mascot system.

---

## 11. What to ask the design tool for

1. Mobile + desktop designs for: Today, Stock page, Learn, Settings, My stocks,
   Sign-in, Pro paywall.
2. A small design system: color tokens for 3 themes × 2 up/down conventions, type
   scale, spacing, radius, icon set, components (card, badge, gauge, range bar,
   signal row, timeline item, tab bar, toggle, locked overlay, ad slot).
3. The "Sources & how we decided" pattern (§6).
4. A logo / ant mascot direction.
5. Empty, loading, stale, locked states.

Keep: the slogan, move-type labels, weather metaphor, Easy/Advanced toggle, the
guardrails in §2.
