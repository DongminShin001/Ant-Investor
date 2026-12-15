// Placeholder data until Phase 2 fills Supabase with real prices and summaries.
// Everything here is generated: prices are a seeded random walk and the "why"
// texts are made up. The UI labels it as sample data everywhere it appears.
import type { Candle, MoveEvent, StockDetail } from "./types";

const END_DATE = "2026-12-11"; // last sample trading day (a Friday)
const HISTORY_DAYS = 3 * 252; // ~3 years of trading days
export const SAMPLE_UPDATED_AT = "2026-12-11T21:10:00Z";

interface SampleEventSeed {
  daysAgo: number;
  pct: number;
  easy: string;
  advanced: string;
}

interface SampleStockSeed {
  ticker: string;
  name: string;
  sector: string;
  startPrice: number;
  drift: number; // average daily move, %
  vol: number; // typical daily move size, %
  baseVolume: number;
  drivers: string[];
  events: SampleEventSeed[]; // events[0] must be daysAgo 0 (today)
}

const SEEDS: SampleStockSeed[] = [
  {
    ticker: "NVDA",
    name: "NVIDIA",
    sector: "Semiconductors",
    startPrice: 42,
    drift: 0.22,
    vol: 2.1,
    baseVolume: 240_000_000,
    drivers: ["Sample: chip demand outlook raised", "Sample: chip stocks rallied together"],
    events: [
      { daysAgo: 0, pct: 2.4, easy: "Sample: AI chip demand news pushed the stock up today.", advanced: "Sample: a large cloud customer said it would spend more on data centers next year, and chip stocks rose together." },
      { daysAgo: 9, pct: -5.2, easy: "Sample: worries about chip export rules pulled it down.", advanced: "Sample: reports of tighter export rules raised fears that some overseas sales could be blocked." },
      { daysAgo: 41, pct: 8.7, easy: "Sample: earnings beat expectations by a wide margin.", advanced: "Sample: quarterly sales and the outlook for next quarter both came in well above what analysts expected." },
      { daysAgo: 120, pct: -6.1, easy: "Sample: investors took profits after a long run-up.", advanced: "Sample: no major news. After a strong rally, many investors sold to lock in gains, and the whole sector dipped." },
      { daysAgo: 230, pct: 7.3, easy: "Sample: a new chip launch got a strong reaction.", advanced: "Sample: the company showed its next chip generation and several big customers announced orders." },
      { daysAgo: 400, pct: -7.8, easy: "Sample: a broad tech sell-off hit chip stocks hardest.", advanced: "Sample: rising interest-rate expectations hit high-growth stocks, and chipmakers fell the most." },
      { daysAgo: 560, pct: 9.4, easy: "Sample: sales forecast jumped on data-center demand.", advanced: "Sample: the company raised its yearly forecast, saying data-center demand was far stronger than planned." },
    ],
  },
  {
    ticker: "TSLA",
    name: "Tesla",
    sector: "Automakers",
    startPrice: 210,
    drift: 0.05,
    vol: 3.0,
    baseVolume: 95_000_000,
    drivers: ["Sample: delivery estimates cut", "Sample: price cuts in key markets"],
    events: [
      { daysAgo: 0, pct: -1.8, easy: "Sample: delivery worries pulled the stock down.", advanced: "Sample: two analysts lowered their delivery estimates for the quarter, pointing to weaker demand in Europe." },
      { daysAgo: 15, pct: 6.9, easy: "Sample: self-driving update excited investors.", advanced: "Sample: the company announced a wider rollout of its driver-assist software, and the stock jumped." },
      { daysAgo: 66, pct: -9.1, easy: "Sample: profit margins came in lower than hoped.", advanced: "Sample: earnings showed price cuts squeezed profit per car more than analysts expected." },
      { daysAgo: 190, pct: 11.2, easy: "Sample: record deliveries surprised the market.", advanced: "Sample: quarterly deliveries hit a record, well above estimates, easing demand worries." },
      { daysAgo: 350, pct: -8.4, easy: "Sample: a recall announcement weighed on the stock.", advanced: "Sample: a software recall covering many cars raised safety and cost questions." },
      { daysAgo: 520, pct: 10.5, easy: "Sample: earnings beat and a cheaper model was teased.", advanced: "Sample: results beat estimates and the company hinted at a lower-priced model sooner than expected." },
    ],
  },
  {
    ticker: "AAPL",
    name: "Apple",
    sector: "Consumer tech",
    startPrice: 150,
    drift: 0.06,
    vol: 1.3,
    baseVolume: 55_000_000,
    drivers: ["Sample: services growth steady", "Sample: market quiet"],
    events: [
      { daysAgo: 0, pct: 0.6, easy: "Sample: a quiet day with no major news.", advanced: "Sample: the stock moved with the overall market. No company-specific news stood out." },
      { daysAgo: 30, pct: 4.6, easy: "Sample: strong phone sales in Asia lifted shares.", advanced: "Sample: industry data showed new phone sales in Asia were stronger than expected." },
      { daysAgo: 160, pct: -4.9, easy: "Sample: a legal ruling on app store fees hurt shares.", advanced: "Sample: a court ruling could force changes to app store fees, a profitable part of the business." },
      { daysAgo: 300, pct: 5.8, easy: "Sample: earnings beat and a big buyback was announced.", advanced: "Sample: results beat estimates and the company announced a large share buyback." },
      { daysAgo: 610, pct: -4.4, easy: "Sample: supplier warnings raised demand worries.", advanced: "Sample: a major parts supplier cut its forecast, hinting at weaker phone orders." },
    ],
  },
  {
    ticker: "MSFT",
    name: "Microsoft",
    sector: "Software",
    startPrice: 280,
    drift: 0.08,
    vol: 1.3,
    baseVolume: 24_000_000,
    drivers: ["Sample: cloud growth steady"],
    events: [
      { daysAgo: 0, pct: 1.1, easy: "Sample: cloud optimism gave a small lift.", advanced: "Sample: an analyst raised their target, citing steady cloud growth. The move was small." },
      { daysAgo: 52, pct: 5.4, easy: "Sample: cloud sales grew faster than expected.", advanced: "Sample: quarterly cloud revenue growth sped up, beating estimates." },
      { daysAgo: 250, pct: -4.6, easy: "Sample: higher spending plans worried investors.", advanced: "Sample: the company said it would spend much more on data centers, which could squeeze profits for a while." },
      { daysAgo: 480, pct: 6.2, easy: "Sample: AI products drove a strong quarter.", advanced: "Sample: subscriptions to new AI features grew quickly and lifted the outlook." },
    ],
  },
  {
    ticker: "AMZN",
    name: "Amazon",
    sector: "E-commerce & cloud",
    startPrice: 120,
    drift: 0.09,
    vol: 1.8,
    baseVolume: 45_000_000,
    drivers: ["Sample: holiday shopping data", "Sample: retail stocks fell"],
    events: [
      { daysAgo: 0, pct: -0.9, easy: "Sample: retail stocks slipped on holiday spending data.", advanced: "Sample: early holiday spending data came in slightly soft, and most retail stocks dipped." },
      { daysAgo: 35, pct: 7.8, easy: "Sample: cloud and ad growth beat expectations.", advanced: "Sample: both the cloud business and advertising grew faster than analysts expected." },
      { daysAgo: 210, pct: -5.7, easy: "Sample: a weak profit forecast hit the stock.", advanced: "Sample: the company guided next-quarter profit below estimates because of higher shipping costs." },
      { daysAgo: 450, pct: 8.1, easy: "Sample: cost cuts lifted profit sharply.", advanced: "Sample: earlier cost cutting showed up in results, and profit beat estimates by a wide margin." },
    ],
  },
  {
    ticker: "META",
    name: "Meta Platforms",
    sector: "Social media",
    startPrice: 180,
    drift: 0.16,
    vol: 2.0,
    baseVolume: 18_000_000,
    drivers: ["Sample: ad market recovery", "Sample: analyst upgrade"],
    events: [
      { daysAgo: 0, pct: 3.2, easy: "Sample: an analyst upgrade pushed shares higher.", advanced: "Sample: a large bank upgraded the stock, saying ad prices are recovering faster than expected." },
      { daysAgo: 22, pct: -6.4, easy: "Sample: heavy spending plans spooked investors.", advanced: "Sample: the company raised its spending forecast for AI projects, worrying investors about profits." },
      { daysAgo: 140, pct: 9.8, easy: "Sample: ad revenue jumped and beat forecasts.", advanced: "Sample: advertising revenue grew much faster than expected, helped by better ad targeting." },
      { daysAgo: 380, pct: -7.2, easy: "Sample: new privacy rules raised ad worries.", advanced: "Sample: proposed privacy rules could make targeted ads harder, a key part of the business." },
      { daysAgo: 590, pct: 12.4, easy: "Sample: a first-ever dividend and strong results.", advanced: "Sample: the company announced its first dividend alongside results that beat estimates." },
    ],
  },
];

/** Deterministic PRNG so server and client render the same numbers. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(text: string): number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** The last `count` weekdays up to and including `end`, oldest first. */
function tradingDays(end: string, count: number): string[] {
  const days: string[] = [];
  const d = new Date(`${end}T00:00:00Z`);
  while (days.length < count) {
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) days.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return days.reverse();
}

const round = (n: number) => Math.round(n * 100) / 100;

function buildDetail(seed: SampleStockSeed): StockDetail {
  const rand = mulberry32(seedOf(seed.ticker));
  const days = tradingDays(END_DATE, HISTORY_DAYS);
  const eventByIndex = new Map(seed.events.map((e) => [days.length - 1 - e.daysAgo, e]));

  const candles: Candle[] = [];
  let prev = seed.startPrice;
  days.forEach((time, i) => {
    const event = eventByIndex.get(i);
    // Normal days: small random move, capped so only events look like big moves.
    const normal = Math.max(-3, Math.min(3, seed.drift + (rand() - 0.5) * 2 * seed.vol));
    const pct = event ? event.pct : normal;
    const close = prev * (1 + pct / 100);
    const open = prev * (1 + (rand() - 0.5) * 0.006);
    const high = Math.max(open, close) * (1 + rand() * 0.012);
    const low = Math.min(open, close) * (1 - rand() * 0.012);
    const volume = Math.round(
      seed.baseVolume * (0.7 + rand() * 0.6) * (event ? 1.8 + Math.abs(event.pct) / 4 : 1),
    );
    candles.push({ time, open: round(open), high: round(high), low: round(low), close: round(close), volume });
    prev = close;
  });

  const events: MoveEvent[] = seed.events
    .map((e) => ({ time: days[days.length - 1 - e.daysAgo], changePct: e.pct, easy: e.easy, advanced: e.advanced }))
    .sort((a, b) => b.time.localeCompare(a.time));

  const today = seed.events[0];
  const last = candles[candles.length - 1];
  return {
    sector: seed.sector,
    candles,
    events,
    summary: {
      ticker: seed.ticker,
      name: seed.name,
      price: last.close,
      changePct: today.pct,
      easySummary: today.easy,
      advancedSummary: today.advanced,
      drivers: seed.drivers,
      sentiment: today.pct > 1 ? "bullish" : today.pct < -1 ? "bearish" : "neutral",
      updatedAt: SAMPLE_UPDATED_AT,
    },
  };
}

const DETAILS = new Map(SEEDS.map((s) => [s.ticker, buildDetail(s)]));

export const SAMPLE_TICKERS = SEEDS.map((s) => s.ticker);

export function getSampleDetail(ticker: string): StockDetail | undefined {
  return DETAILS.get(ticker.toUpperCase());
}

/** Summary plus the last 30 closes, for cards with a sparkline. */
export function getSampleCards() {
  return SEEDS.map((s) => {
    const d = DETAILS.get(s.ticker)!;
    return { ...d.summary, sector: d.sector, spark: d.candles.slice(-30).map((c) => c.close) };
  });
}

export type CardData = ReturnType<typeof getSampleCards>[number];

export const SAMPLE_INDICES = [
  { name: "S&P 500", value: 6812.4, changePct: 0.42 },
  { name: "Nasdaq", value: 23104.9, changePct: 0.81 },
  { name: "Dow", value: 47220.1, changePct: -0.12 },
  { name: "Russell 2000", value: 2388.6, changePct: -0.35 },
  { name: "VIX", value: 14.8, changePct: -3.1 },
  { name: "US 10Y", value: 4.12, changePct: 0.9 },
  { name: "Gold", value: 2715.3, changePct: 0.3 },
  { name: "Oil (WTI)", value: 68.9, changePct: -1.4 },
];

export const SAMPLE_MOOD = { score: 64, label: "Confident" };

export const SAMPLE_MACRO = [
  { name: "Inflation (CPI, yearly)", value: "2.7%", note: "Prices rising a bit faster than the 2% target" },
  { name: "Fed interest rate", value: "3.75–4.00%", note: "Unchanged at the last meeting" },
  { name: "Unemployment", value: "4.2%", note: "Job market still fairly strong" },
  { name: "10-year Treasury", value: "4.12%", note: "Higher yields can weigh on growth stocks" },
];

export const SAMPLE_CALENDAR = [
  { day: "Tue", time: "8:30 AM", event: "Consumer prices (CPI)", impact: "high" as const },
  { day: "Wed", time: "2:00 PM", event: "Fed interest-rate decision", impact: "high" as const },
  { day: "Thu", time: "8:30 AM", event: "Weekly jobless claims", impact: "medium" as const },
  { day: "Fri", time: "10:00 AM", event: "Consumer sentiment", impact: "low" as const },
];
