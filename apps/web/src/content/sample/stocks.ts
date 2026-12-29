// Sample stocks until Phase 2 fills Supabase with real prices and summaries.
// Prices are a seeded random walk; the "why" words are in ./text.*.ts.
import {
  bigPicture,
  diagnose,
  health,
  valueCheck,
  type BigPicture,
  type Check,
  type CompanyReport,
  type MoveKind,
  type MoveScope,
} from "@/lib/analysis";
import type { Candle } from "@/lib/types";
import type { Basis } from "@/lib/types";
import type { ByTicker, Content, Correction, DayHeadlines, Filing, StockWhy, Ticker } from "../types";
import { textEn, type SampleText } from "./text.en";

const END_DATE = "2026-12-11"; // last sample trading day (a Friday)
const HISTORY_DAYS = 3 * 252; // ~3 years of trading days
export const SAMPLE_UPDATED_AT = "2026-12-11T21:10:00Z";

type ReasonKey = keyof SampleText["reasons"];

interface EventSeed {
  daysAgo: number;
  pct: number;
  reason: ReasonKey;
  market: number; // whole-market move that day, %
  news: boolean;
  volMult?: number; // override the volume spike
}

interface Fundamentals {
  pe: number;
  peAvg5y: number;
  revenueGrowthPct: number;
  profitMarginPct: number;
  debtToEquity: number;
}

interface StockSeed {
  ticker: string;
  name: string;
  sector: Ticker["sector"];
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
  {
    ticker: "GOOGL", name: "Alphabet", sector: "internet", startPrice: 130, drift: 0.11, vol: 1.6, baseVolume: 30e6, shortInterestPct: 0.8,
    fundamentals: { pe: 25, peAvg5y: 24, revenueGrowthPct: 14, profitMarginPct: 31, debtToEquity: 0.1 },
    events: [
      { daysAgo: 0, pct: 1.4, reason: "productLaunch", market: 0.4, news: true },
      { daysAgo: 38, pct: 6.1, reason: "earningsBeat", market: 0.3, news: true },
      { daysAgo: 175, pct: -5.3, reason: "regulation", market: -0.4, news: true },
      { daysAgo: 420, pct: 5.2, reason: "buyback", market: 0.6, news: true },
    ],
  },
  {
    ticker: "AVGO", name: "Broadcom", sector: "semis", startPrice: 90, drift: 0.18, vol: 2.2, baseVolume: 28e6, shortInterestPct: 1.2,
    fundamentals: { pe: 41, peAvg5y: 32, revenueGrowthPct: 24, profitMarginPct: 27, debtToEquity: 0.9 },
    events: [
      { daysAgo: 0, pct: 4.3, reason: "earningsBeat", market: 0.4, news: true },
      { daysAgo: 27, pct: -4.8, reason: "spendingWorries", market: -0.5, news: true },
      { daysAgo: 205, pct: 7.6, reason: "guidanceUp", market: 0.4, news: true },
      { daysAgo: 400, pct: -6.0, reason: "rateFears", market: -3.2, news: true },
    ],
  },
  {
    ticker: "PLTR", name: "Palantir", sector: "software", startPrice: 25, drift: 0.24, vol: 3.0, baseVolume: 60e6, shortInterestPct: 3.1,
    fundamentals: { pe: 190, peAvg5y: 150, revenueGrowthPct: 38, profitMarginPct: 22, debtToEquity: 0.1 },
    events: [
      { daysAgo: 0, pct: -3.6, reason: "profitTaking", market: 0.4, news: false },
      { daysAgo: 24, pct: 9.2, reason: "earningsBeat", market: 0.2, news: true },
      { daysAgo: 150, pct: -8.8, reason: "spendingWorries", market: -0.6, news: true },
      { daysAgo: 330, pct: 10.7, reason: "guidanceUp", market: 0.5, news: true },
    ],
  },
  {
    ticker: "AMD", name: "AMD", sector: "semis", startPrice: 110, drift: 0.09, vol: 2.5, baseVolume: 50e6, shortInterestPct: 2.4,
    fundamentals: { pe: 44, peAvg5y: 48, revenueGrowthPct: 18, profitMarginPct: 9, debtToEquity: 0.1 },
    events: [
      { daysAgo: 0, pct: 1.9, reason: "demandStrong", market: 0.4, news: true },
      { daysAgo: 33, pct: -6.7, reason: "earningsMiss", market: -0.2, news: true },
      { daysAgo: 220, pct: 8.3, reason: "productLaunch", market: 0.3, news: true },
      { daysAgo: 400, pct: -5.9, reason: "rateFears", market: -3.2, news: true },
    ],
  },
];

/** Reasons a company would announce itself, and the 8-K item it would use. */
const FILED_AS: Partial<Record<ReasonKey, string>> = { earningsBeat: "2.02", earningsMiss: "2.02", guidanceUp: "7.01", buyback: "8.01" };

const basisOf = (e: EventSeed): Basis => (!e.news ? "none" : FILED_AS[e.reason] ? "official" : "news");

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
  events: { time: string; index: number; seed: EventSeed; kind: MoveKind; scope: MoveScope; checks: Check[] }[];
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
      const { kind, scope, checks } = diagnose(candles, index, {
        hasNews: e.news,
        marketMovePct: e.market,
        shortInterestPct: seed.shortInterestPct,
      });
      return { time: days[index], index, seed: e, kind, scope, checks };
    })
    .sort((a, b) => b.time.localeCompare(a.time));

  return { seed, candles, events, big: bigPicture(candles) };
}

const BUILT = new Map(SEEDS.map((s) => [s.ticker, build(s)]));

const byTicker = <T>(get: (b: Built) => T): ByTicker<T> => Object.fromEntries([...BUILT].map(([t, b]) => [t, get(b)]));

/** The words for each move, newest first. */
export function sampleStockWhy(text: SampleText): ByTicker<StockWhy[]> {
  return byTicker((b) =>
    b.events.map((e) => {
      const { easy, advanced, headline } = text.reasons[e.seed.reason];
      return { time: e.time, easy, advanced, headline: e.seed.news ? headline || null : null, headlineSource: null, basis: basisOf(e.seed) };
    }),
  );
}

/** What today's news said. Stocks without news today have none. */
export function sampleStockNews(text: SampleText): ByTicker<StockWhy[]> {
  const news: Partial<Record<ReasonKey, { easy: string; advanced: string }>> = text.news;
  return Object.fromEntries(
    Object.entries(sampleStockWhy(text)).flatMap(([ticker, [today]]) => {
      const words = news[BUILT.get(ticker)!.events[0].seed.reason];
      return words && today.headline ? [[ticker, [{ ...today, ...words }]]] : [];
    }),
  );
}

export const SAMPLE_NEWS_URL = "https://example.com/";

/** Titles stay in the news site's own language, like real ones. */
function sampleHeadlines(b: Built): DayHeadlines {
  const { time, seed } = b.events[0];
  const title = seed.news ? textEn.reasons[seed.reason].headline : "";
  return { day: time, items: title ? [{ title, source: "Sample News", url: SAMPLE_NEWS_URL, publishedAt: `${time}T15:00:00Z` }] : [] };
}

/** One example of a replaced explanation: the stock's newest move with news. */
export function sampleCorrections(text: SampleText): Correction[] {
  const { time } = BUILT.get("NVDA")!.events[1];
  return [{ ticker: "NVDA", time, said: text.reasons.profitTaking.easy, fixed: text.reasons.regulation.easy, correctedAt: "2026-12-07" }];
}

/** Made-up filings. The links open the company's real filing list, since these ones don't exist. */
function sampleFilings(b: Built): Filing[] {
  return b.events.flatMap((e): Filing[] => {
    const item = FILED_AS[e.seed.reason];
    if (!item) return [];
    const url = `https://www.sec.gov/edgar/browse/?CIK=${b.seed.ticker}`;
    const filedAt = `${e.time}T12:30:00Z`;
    const report: Filing[] = item === "2.02" ? [{ form: "10-Q", items: [], filedAt, url }] : [];
    return [...report, { form: "8-K", items: [item], filedAt, url }];
  });
}

/** Made-up reports: every company sells exactly $100 billion, so nobody takes them for real. */
function sampleReport({ seed }: Built): CompanyReport {
  const f = seed.fundamentals;
  const revenue = 100e9;
  const equity = 50e9;
  return {
    periodEnd: "2026-09-30",
    filedAt: "2026-10-29",
    form: "10-Q",
    url: `https://www.sec.gov/edgar/browse/?CIK=${seed.ticker}`,
    revenue,
    revenueBefore: Math.round(revenue / (1 + f.revenueGrowthPct / 100)),
    operatingIncome: Math.round((revenue * f.profitMarginPct) / 100),
    owed: Math.round(equity * f.debtToEquity),
    owedIsEverything: seed.ticker === "PLTR",
    equity,
  };
}

/** Daily closes of an S&P 500 stand-in, scaled so the last value is `lastClose`. */
export function sampleMarketHistory(lastClose: number): Content["marketHistory"] {
  const rand = mulberry32(seedOf("SPX"));
  const days = tradingDays(END_DATE, HISTORY_DAYS);
  const raw: number[] = [];
  let p = 100;
  for (let i = 0; i < days.length; i++) {
    p *= 1 + (0.06 + (rand() - 0.5) * 1.8) / 100;
    raw.push(p);
  }
  const k = lastClose / raw[raw.length - 1];
  return { days, closes: raw.map((v) => round(v * k)) };
}

export const sampleStocks = {
  tickers: SEEDS.map(({ ticker, name, sector }) => ({ ticker, name, sector })),
  stockPrices: byTicker((b) => ({ price: b.candles[b.candles.length - 1].close, changePct: b.events[0].seed.pct })),
  stockHistory: byTicker((b) => b.candles),
  stockMoveType: byTicker((b) => b.events.map((e) => ({ time: e.time, changePct: e.seed.pct, kind: e.kind, scope: e.scope, checks: e.checks }))),
  stockFilings: byTicker(sampleFilings),
  stockHeadlines: byTicker(sampleHeadlines),
  stockWeather: byTicker((b) => b.big),
  stockHealth: byTicker((b) => ({ ...sampleReport(b), ...health(sampleReport(b)) })),
  stockValue: byTicker((b) => valueCheck(b.candles, b.seed.fundamentals)),
} satisfies Partial<Content>;
