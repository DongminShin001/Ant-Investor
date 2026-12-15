// Placeholder data until Phase 2 fills Supabase with real prices and summaries.
// Prices are a seeded random walk; the "why" texts come from the dictionaries'
// `reasons` section. The UI labels all of it as sample data.
import type { Dictionary } from "@/i18n/dictionaries/en";
import {
  bigPicture,
  diagnose,
  health,
  valueCheck,
  type BigPicture,
  type Check,
  type Fundamentals,
  type MoveKind,
} from "./analysis";
import type { Candle, MoveEvent } from "./types";

const END_DATE = "2026-12-11"; // last sample trading day (a Friday)
const HISTORY_DAYS = 3 * 252; // ~3 years of trading days
export const SAMPLE_UPDATED_AT = "2026-12-11T21:10:00Z";

type ReasonKey = keyof Dictionary["reasons"];
type SectorKey = keyof Dictionary["sectors"];

interface EventSeed {
  daysAgo: number;
  pct: number;
  reason: ReasonKey;
  market: number; // whole-market move that day, %
  news: boolean;
  volMult?: number; // override the volume spike
}

interface StockSeed {
  ticker: string;
  name: string;
  sector: SectorKey;
  startPrice: number;
  drift: number; // average daily move, %
  vol: number; // typical daily move size, %
  baseVolume: number;
  shortInterestPct: number;
  fundamentals: Fundamentals;
  events: EventSeed[]; // events[0] is today (daysAgo 0)
}

const SEEDS: StockSeed[] = [
  {
    ticker: "NVDA", name: "NVIDIA", sector: "semis", startPrice: 42, drift: 0.22, vol: 2.1, baseVolume: 240e6, shortInterestPct: 1.1,
    fundamentals: { pe: 48, peAvg5y: 55, revenueGrowthPct: 62, profitMarginPct: 53, debtToEquity: 0.2 },
    events: [
      { daysAgo: 0, pct: 2.4, reason: "demandStrong", market: 0.4, news: true },
      { daysAgo: 9, pct: -5.2, reason: "regulation", market: -0.3, news: true },
      { daysAgo: 41, pct: 8.7, reason: "earningsBeat", market: 0.2, news: true },
      { daysAgo: 120, pct: -6.1, reason: "profitTaking", market: -0.4, news: false },
      { daysAgo: 230, pct: 7.3, reason: "productLaunch", market: 0.5, news: true },
      { daysAgo: 400, pct: -7.8, reason: "rateFears", market: -2.1, news: true },
      { daysAgo: 560, pct: 9.4, reason: "guidanceUp", market: 0.6, news: true },
    ],
  },
  {
    ticker: "TSLA", name: "Tesla", sector: "autos", startPrice: 210, drift: 0.05, vol: 3.0, baseVolume: 95e6, shortInterestPct: 11.4,
    fundamentals: { pe: 92, peAvg5y: 70, revenueGrowthPct: 3, profitMarginPct: 7, debtToEquity: 0.1 },
    events: [
      { daysAgo: 0, pct: -1.8, reason: "demandWorries", market: 0.4, news: true },
      { daysAgo: 15, pct: 6.9, reason: "shortSqueeze", market: 0.3, news: false },
      { daysAgo: 66, pct: -9.1, reason: "earningsMiss", market: 0.1, news: true },
      { daysAgo: 190, pct: 11.2, reason: "demandStrong", market: 0.4, news: true },
      { daysAgo: 350, pct: -8.4, reason: "regulation", market: -0.2, news: true },
      { daysAgo: 520, pct: 10.5, reason: "earningsBeat", market: 0.9, news: true },
    ],
  },
  {
    ticker: "AAPL", name: "Apple", sector: "consumerTech", startPrice: 150, drift: 0.06, vol: 1.3, baseVolume: 55e6, shortInterestPct: 0.8,
    fundamentals: { pe: 31, peAvg5y: 28, revenueGrowthPct: 5, profitMarginPct: 25, debtToEquity: 1.6 },
    events: [
      { daysAgo: 0, pct: 0.6, reason: "quietDay", market: 0.4, news: false },
      { daysAgo: 30, pct: 4.6, reason: "demandStrong", market: 0.3, news: true },
      { daysAgo: 160, pct: -4.9, reason: "regulation", market: -0.2, news: true },
      { daysAgo: 300, pct: 5.8, reason: "buyback", market: 0.5, news: true },
      { daysAgo: 400, pct: -4.1, reason: "rateFears", market: -3.2, news: true },
      { daysAgo: 610, pct: -4.4, reason: "demandWorries", market: -0.6, news: true },
    ],
  },
  {
    ticker: "MSFT", name: "Microsoft", sector: "software", startPrice: 280, drift: 0.08, vol: 1.3, baseVolume: 24e6, shortInterestPct: 0.7,
    fundamentals: { pe: 34, peAvg5y: 33, revenueGrowthPct: 15, profitMarginPct: 36, debtToEquity: 0.3 },
    events: [
      { daysAgo: 0, pct: 1.1, reason: "analystUpgrade", market: 0.4, news: true },
      { daysAgo: 52, pct: 5.4, reason: "earningsBeat", market: 0.3, news: true },
      { daysAgo: 250, pct: -4.6, reason: "spendingWorries", market: -0.1, news: true },
      { daysAgo: 400, pct: -4.3, reason: "rateFears", market: -3.2, news: true },
      { daysAgo: 480, pct: 6.2, reason: "productLaunch", market: 0.7, news: true },
    ],
  },
  {
    ticker: "AMZN", name: "Amazon", sector: "ecommerce", startPrice: 120, drift: 0.09, vol: 1.8, baseVolume: 45e6, shortInterestPct: 0.9,
    fundamentals: { pe: 38, peAvg5y: 62, revenueGrowthPct: 11, profitMarginPct: 10, debtToEquity: 0.5 },
    events: [
      { daysAgo: 0, pct: -0.9, reason: "demandWorries", market: 0.4, news: true, volMult: 0.6 },
      { daysAgo: 35, pct: 7.8, reason: "earningsBeat", market: 0.2, news: true },
      { daysAgo: 210, pct: -5.7, reason: "earningsMiss", market: -0.3, news: true },
      { daysAgo: 450, pct: 8.1, reason: "guidanceUp", market: 0.5, news: true },
    ],
  },
  {
    ticker: "META", name: "Meta Platforms", sector: "social", startPrice: 180, drift: 0.16, vol: 2.0, baseVolume: 18e6, shortInterestPct: 1.3,
    fundamentals: { pe: 26, peAvg5y: 24, revenueGrowthPct: 19, profitMarginPct: 37, debtToEquity: 0.3 },
    events: [
      { daysAgo: 0, pct: 3.2, reason: "analystUpgrade", market: 0.4, news: true },
      { daysAgo: 22, pct: -6.4, reason: "spendingWorries", market: -0.2, news: true },
      { daysAgo: 140, pct: 9.8, reason: "earningsBeat", market: 0.3, news: true },
      { daysAgo: 380, pct: -7.2, reason: "regulation", market: -0.5, news: true },
      { daysAgo: 590, pct: 12.4, reason: "buyback", market: 0.8, news: true },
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

interface Built {
  seed: StockSeed;
  candles: Candle[];
  events: { time: string; index: number; seed: EventSeed; kind: MoveKind; checks: Check[] }[];
  big: BigPicture;
}

function build(seed: StockSeed): Built {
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
    const spike = event
      ? (event.volMult ?? (Math.abs(event.pct) >= 3 ? 1.8 + Math.abs(event.pct) / 4 : 1 + Math.abs(event.pct) / 3))
      : 1;
    const volume = Math.round(seed.baseVolume * (0.85 + rand() * 0.3) * spike);
    candles.push({ time, open: round(open), high: round(high), low: round(low), close: round(close), volume });
    prev = close;
  });

  const events = seed.events
    .map((e) => {
      const index = days.length - 1 - e.daysAgo;
      const { kind, checks } = diagnose(candles, index, {
        hasNews: e.news,
        marketMovePct: e.market,
        shortInterestPct: seed.shortInterestPct,
      });
      return { time: days[index], index, seed: e, kind, checks };
    })
    .sort((a, b) => b.time.localeCompare(a.time));

  return { seed, candles, events, big: bigPicture(candles) };
}

const BUILT = new Map(SEEDS.map((s) => [s.ticker, build(s)]));

export const SAMPLE_TICKERS = SEEDS.map((s) => s.ticker);

function base(b: Built, dict: Dictionary) {
  const today = b.events[0];
  const reason = dict.reasons[today.seed.reason];
  return {
    ticker: b.seed.ticker,
    name: b.seed.name,
    sector: dict.sectors[b.seed.sector],
    price: b.candles[b.candles.length - 1].close,
    changePct: today.seed.pct,
    easy: reason.easy,
    advanced: reason.advanced,
    kind: today.kind,
    trend: b.big.trend,
    value: valueCheck(b.candles, b.seed.fundamentals).level,
    updatedAt: SAMPLE_UPDATED_AT,
  };
}

export function getSampleCards(dict: Dictionary) {
  return SEEDS.map((s) => {
    const b = BUILT.get(s.ticker)!;
    return { ...base(b, dict), spark: b.candles.slice(-30).map((c) => c.close) };
  });
}

export type CardData = ReturnType<typeof getSampleCards>[number];

export function getSampleStock(ticker: string, dict: Dictionary) {
  const b = BUILT.get(ticker.toUpperCase());
  if (!b) return undefined;
  const events: MoveEvent[] = b.events.map((e) => ({
    time: e.time,
    changePct: e.seed.pct,
    easy: dict.reasons[e.seed.reason].easy,
    advanced: dict.reasons[e.seed.reason].advanced,
    kind: e.kind,
    checks: e.checks,
    headline: e.seed.news ? dict.reasons[e.seed.reason].headline || null : null,
  }));
  return {
    ...base(b, dict),
    candles: b.candles,
    events,
    checks: b.events[0].checks,
    big: b.big,
    valueCheck: valueCheck(b.candles, b.seed.fundamentals),
    health: health(b.seed.fundamentals),
  };
}

export const SAMPLE_INDICES = [
  { key: "sp500", value: 6812.4, changePct: 0.42 },
  { key: "nasdaq", value: 23104.9, changePct: 0.81 },
  { key: "dow", value: 47220.1, changePct: -0.12 },
  { key: "russell", value: 2388.6, changePct: -0.35 },
  { key: "vix", value: 14.8, changePct: -3.1 },
  { key: "us10y", value: 4.12, changePct: 0.9 },
  { key: "gold", value: 2715.3, changePct: 0.3 },
  { key: "oil", value: 68.9, changePct: -1.4 },
] as const;

/** Ticker list for search. */
export const SAMPLE_SEARCH = SEEDS.map((s) => ({ ticker: s.ticker, name: s.name }));

/** Daily closes for every sample stock plus an S&P 500 benchmark, for "My index". */
export function getSampleIndexData() {
  const rand = mulberry32(seedOf("SPX"));
  const days = tradingDays(END_DATE, HISTORY_DAYS);
  const raw: number[] = [];
  let p = 100;
  for (let i = 0; i < days.length; i++) {
    p *= 1 + (0.06 + (rand() - 0.5) * 1.8) / 100;
    raw.push(p);
  }
  // Scale so the last value matches the index tape.
  const k = SAMPLE_INDICES[0].value / raw[raw.length - 1];
  return {
    days,
    benchmark: raw.map((v) => round(v * k)),
    stocks: SEEDS.map((s) => ({ ticker: s.ticker, name: s.name, closes: BUILT.get(s.ticker)!.candles.map((c) => c.close) })),
  };
}

export type IndexData = ReturnType<typeof getSampleIndexData>;

export const SAMPLE_MOOD_SCORE = 64;
export const SAMPLE_MARKET_TREND = "up" as const;

export const SAMPLE_MACRO = [
  { key: "cpi", value: "2.7%" },
  { key: "fed", value: "3.75–4.00%" },
  { key: "jobs", value: "4.2%" },
  { key: "t10", value: "4.12%" },
] as const;

export const SAMPLE_CALENDAR = [
  { date: "2026-12-15T13:30:00Z", key: "cpi", impact: "high" },
  { date: "2026-12-16T19:00:00Z", key: "fed", impact: "high" },
  { date: "2026-12-17T13:30:00Z", key: "claims", impact: "medium" },
  { date: "2026-12-18T15:00:00Z", key: "sentiment", impact: "low" },
] as const;
