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
  noHealth?: Ticker["noHealth"];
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
  {
    ticker: "SPCX", name: "SpaceX", sector: "space", noHealth: "new", startPrice: 50, drift: 0.05, vol: 1.5, baseVolume: 20e6, shortInterestPct: 1,
    fundamentals: { pe: 30, peAvg5y: 30, revenueGrowthPct: 10, profitMarginPct: 10, debtToEquity: 0.2 },
    events: [
      { daysAgo: 0, pct: 1.7, reason: "demandStrong", market: 0.4, news: true },
    ],
  },
  {
    ticker: "ANT", name: "Anthropic", sector: "software", noHealth: "new", startPrice: 50, drift: 0.05, vol: 1.5, baseVolume: 20e6, shortInterestPct: 1,
    fundamentals: { pe: 30, peAvg5y: 30, revenueGrowthPct: 10, profitMarginPct: 10, debtToEquity: 0.2 },
    events: [
      { daysAgo: 0, pct: -1.2, reason: "quietDay", market: 0.4, news: false },
    ],
  },
  {
    ticker: "BRK.B", name: "Berkshire Hathaway", sector: "finance", noHealth: "finance", startPrice: 420, drift: 0.05, vol: 0.9, baseVolume: 4e6, shortInterestPct: 0.8,
    fundamentals: { pe: 16, peAvg5y: 15, revenueGrowthPct: 4, profitMarginPct: 12, debtToEquity: 0.2 },
    events: [
      { daysAgo: 0, pct: 0.2, reason: "quietDay", market: 0.4, news: false },
    ],
  },
  {
    ticker: "LLY", name: "Eli Lilly", sector: "health", noHealth: "noProfitLine", startPrice: 520, drift: 0.1, vol: 1.7, baseVolume: 3e6, shortInterestPct: 0.9,
    fundamentals: { pe: 38, peAvg5y: 50, revenueGrowthPct: 30, profitMarginPct: 40, debtToEquity: 1.2 },
    events: [
      { daysAgo: 0, pct: 2.1, reason: "productLaunch", market: 0.4, news: true },
      { daysAgo: 48, pct: 6.8, reason: "earningsBeat", market: 0.2, news: true },
    ],
  },
  {
    ticker: "WMT", name: "Walmart", sector: "retail", startPrice: 60, drift: 0.08, vol: 1.1, baseVolume: 18e6, shortInterestPct: 0.9,
    fundamentals: { pe: 34, peAvg5y: 27, revenueGrowthPct: 5, profitMarginPct: 4, debtToEquity: 0.5 },
    events: [
      { daysAgo: 0, pct: -0.7, reason: "quietDay", market: 0.4, news: false },
      { daysAgo: 26, pct: -4.6, reason: "earningsMiss", market: 0.2, news: true },
    ],
  },
  {
    ticker: "MU", name: "Micron", sector: "semis", startPrice: 90, drift: 0.2, vol: 2.7, baseVolume: 22e6, shortInterestPct: 2.6,
    fundamentals: { pe: 20, peAvg5y: 18, revenueGrowthPct: 60, profitMarginPct: 45, debtToEquity: 0.2 },
    events: [
      { daysAgo: 0, pct: 3.4, reason: "demandStrong", market: 0.4, news: true },
      { daysAgo: 60, pct: -7.1, reason: "spendingWorries", market: 0.2, news: true },
    ],
  },
  {
    ticker: "V", name: "Visa", sector: "finance", startPrice: 230, drift: 0.05, vol: 1, baseVolume: 6e6, shortInterestPct: 1.3,
    fundamentals: { pe: 30, peAvg5y: 31, revenueGrowthPct: 12, profitMarginPct: 60, debtToEquity: 0.6 },
    events: [
      { daysAgo: 0, pct: 0.3, reason: "quietDay", market: 0.4, news: false },
      { daysAgo: 44, pct: 4.2, reason: "earningsBeat", market: 0.2, news: true },
    ],
  },
  {
    ticker: "JPM", name: "JPMorgan Chase", sector: "finance", noHealth: "finance", startPrice: 150, drift: 0.08, vol: 1.2, baseVolume: 9e6, shortInterestPct: 0.9,
    fundamentals: { pe: 14, peAvg5y: 12, revenueGrowthPct: 6, profitMarginPct: 35, debtToEquity: 1.2 },
    events: [
      { daysAgo: 0, pct: 0.8, reason: "quietDay", market: 0.4, news: false },
      { daysAgo: 58, pct: 4.4, reason: "earningsBeat", market: 0.2, news: true },
    ],
  },
  {
    ticker: "XOM", name: "ExxonMobil", sector: "energy", noHealth: "noProfitLine", startPrice: 105, drift: 0.03, vol: 1.4, baseVolume: 15e6, shortInterestPct: 1,
    fundamentals: { pe: 14, peAvg5y: 12, revenueGrowthPct: -3, profitMarginPct: 11, debtToEquity: 0.2 },
    events: [
      { daysAgo: 0, pct: -1.5, reason: "demandWorries", market: 0.4, news: true },
      { daysAgo: 72, pct: 4.1, reason: "buyback", market: 0.2, news: true },
    ],
  },
  {
    ticker: "JNJ", name: "Johnson & Johnson", sector: "health", noHealth: "noProfitLine", startPrice: 155, drift: 0.04, vol: 0.9, baseVolume: 8e6, shortInterestPct: 0.8,
    fundamentals: { pe: 17, peAvg5y: 16, revenueGrowthPct: 6, profitMarginPct: 25, debtToEquity: 0.5 },
    events: [
      { daysAgo: 0, pct: 0.1, reason: "quietDay", market: 0.4, news: false },
      { daysAgo: 90, pct: -4.3, reason: "regulation", market: 0.2, news: true },
    ],
  },
  {
    ticker: "MA", name: "Mastercard", sector: "finance", startPrice: 390, drift: 0.05, vol: 1, baseVolume: 3e6, shortInterestPct: 0.8,
    fundamentals: { pe: 35, peAvg5y: 36, revenueGrowthPct: 13, profitMarginPct: 57, debtToEquity: 2.4 },
    events: [
      { daysAgo: 0, pct: 0.5, reason: "quietDay", market: 0.4, news: false },
      { daysAgo: 43, pct: 4.7, reason: "earningsBeat", market: 0.2, news: true },
    ],
  },
  {
    ticker: "IONQ", name: "IonQ", sector: "quantum", startPrice: 14, drift: 0.12, vol: 3, baseVolume: 20e6, shortInterestPct: 17.5,
    fundamentals: { pe: 90, peAvg5y: 90, revenueGrowthPct: 80, profitMarginPct: -90, debtToEquity: 0.1 },
    events: [
      { daysAgo: 0, pct: -4.1, reason: "profitTaking", market: 0.4, news: false },
      { daysAgo: 36, pct: 12.6, reason: "guidanceUp", market: 0.2, news: true },
    ],
  },
  {
    ticker: "INTC", name: "Intel", sector: "semis", startPrice: 32, drift: 0.02, vol: 2.4, baseVolume: 65e6, shortInterestPct: 2.8,
    fundamentals: { pe: 45, peAvg5y: 25, revenueGrowthPct: 2, profitMarginPct: 3, debtToEquity: 0.5 },
    events: [
      { daysAgo: 0, pct: 1.3, reason: "productLaunch", market: 0.4, news: true },
      { daysAgo: 50, pct: -8.2, reason: "earningsMiss", market: 0.2, news: true },
    ],
  },
  {
    ticker: "ORCL", name: "Oracle", sector: "software", startPrice: 110, drift: 0.1, vol: 1.8, baseVolume: 12e6, shortInterestPct: 1.6,
    fundamentals: { pe: 32, peAvg5y: 24, revenueGrowthPct: 14, profitMarginPct: 30, debtToEquity: 1.7 },
    events: [
      { daysAgo: 0, pct: -2.2, reason: "spendingWorries", market: 0.4, news: true },
      { daysAgo: 65, pct: 9.6, reason: "guidanceUp", market: 0.2, news: true },
    ],
  },
  {
    ticker: "NFLX", name: "Netflix", sector: "media", startPrice: 45, drift: 0.1, vol: 1.8, baseVolume: 30e6, shortInterestPct: 1.7,
    fundamentals: { pe: 38, peAvg5y: 40, revenueGrowthPct: 14, profitMarginPct: 30, debtToEquity: 0.5 },
    events: [
      { daysAgo: 0, pct: 0.9, reason: "demandStrong", market: 0.4, news: true },
      { daysAgo: 55, pct: -6.3, reason: "earningsMiss", market: 0.2, news: true },
    ],
  },
  {
    ticker: "COST", name: "Costco", sector: "retail", startPrice: 560, drift: 0.05, vol: 1.1, baseVolume: 2e6, shortInterestPct: 1.5,
    fundamentals: { pe: 48, peAvg5y: 44, revenueGrowthPct: 8, profitMarginPct: 4, debtToEquity: 0.3 },
    events: [
      { daysAgo: 0, pct: 0.4, reason: "quietDay", market: 0.4, news: false },
      { daysAgo: 70, pct: -4.2, reason: "demandWorries", market: 0.2, news: true },
    ],
  },
  {
    ticker: "RKLB", name: "Rocket Lab", sector: "space", startPrice: 8, drift: 0.22, vol: 3, baseVolume: 20e6, shortInterestPct: 9,
    fundamentals: { pe: 150, peAvg5y: 150, revenueGrowthPct: 50, profitMarginPct: -25, debtToEquity: 0.1 },
    events: [
      { daysAgo: 0, pct: 5.3, reason: "demandStrong", market: 0.4, news: true },
      { daysAgo: 29, pct: -9.4, reason: "profitTaking", market: 0.2, news: false },
    ],
  },
  {
    ticker: "HOOD", name: "Robinhood", sector: "finance", noHealth: "finance", startPrice: 12, drift: 0.2, vol: 2.9, baseVolume: 30e6, shortInterestPct: 4.1,
    fundamentals: { pe: 45, peAvg5y: 60, revenueGrowthPct: 40, profitMarginPct: 40, debtToEquity: 0.3 },
    events: [
      { daysAgo: 0, pct: -2.7, reason: "demandWorries", market: 0.4, news: true },
      { daysAgo: 40, pct: 8.9, reason: "earningsBeat", market: 0.2, news: true },
    ],
  },
  {
    ticker: "COIN", name: "Coinbase", sector: "finance", startPrice: 70, drift: 0.12, vol: 3, baseVolume: 9e6, shortInterestPct: 6.2,
    fundamentals: { pe: 40, peAvg5y: 45, revenueGrowthPct: -10, profitMarginPct: 12, debtToEquity: 0.5 },
    events: [
      { daysAgo: 0, pct: -3.3, reason: "demandWorries", market: 0.4, news: true },
      { daysAgo: 42, pct: -8.1, reason: "earningsMiss", market: 0.2, news: true },
    ],
  },
  {
    ticker: "DIS", name: "Disney", sector: "media", startPrice: 95, drift: 0.02, vol: 1.4, baseVolume: 10e6, shortInterestPct: 1.1,
    fundamentals: { pe: 19, peAvg5y: 28, revenueGrowthPct: 6, profitMarginPct: 17, debtToEquity: 0.4 },
    events: [
      { daysAgo: 0, pct: 1, reason: "productLaunch", market: 0.4, news: true },
      { daysAgo: 24, pct: 5.1, reason: "earningsBeat", market: 0.2, news: true },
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

const byTicker = <T>(get: (b: Built) => T, when: (s: StockSeed) => boolean = () => true): ByTicker<T> =>
  Object.fromEntries([...BUILT].flatMap(([t, b]) => (when(b.seed) ? [[t, get(b)]] : [])));

/** Like live data: a newly listed company has no long price history yet. */
const hasPrices = (s: StockSeed) => s.noHealth !== "new";

/** The words for each move, newest first. */
export const sampleStockWhy = (text: SampleText): ByTicker<StockWhy[]> => whyOf(text, hasPrices);

function whyOf(text: SampleText, when?: (s: StockSeed) => boolean): ByTicker<StockWhy[]> {
  return byTicker((b) =>
    b.events.map((e) => {
      const { easy, advanced, headline } = text.reasons[e.seed.reason];
      return { time: e.time, easy, advanced, headline: e.seed.news ? headline || null : null, headlineSource: null, basis: basisOf(e.seed) };
    }),
    when,
  );
}

/** What today's news said. Stocks without news today have none. */
export function sampleStockNews(text: SampleText): ByTicker<StockWhy[]> {
  const news: Partial<Record<ReasonKey, { easy: string; advanced: string }>> = text.news;
  return Object.fromEntries(
    Object.entries(whyOf(text)).flatMap(([ticker, [today]]) => {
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
  tickers: SEEDS.map(({ ticker, name, sector, noHealth = null }) => ({ ticker, name, sector, noHealth })),
  stockPrices: byTicker((b) => ({ price: b.candles[b.candles.length - 1].close, changePct: b.events[0].seed.pct }), hasPrices),
  stockHistory: byTicker((b) => b.candles, hasPrices),
  stockMoveType: byTicker((b) => b.events.map((e) => ({ time: e.time, changePct: e.seed.pct, kind: e.kind, scope: e.scope, checks: e.checks })), hasPrices),
  stockFilings: byTicker(sampleFilings),
  stockHeadlines: byTicker(sampleHeadlines),
  stockWeather: byTicker((b) => b.big, hasPrices),
  stockHealth: byTicker((b) => ({ ...sampleReport(b), ...health(sampleReport(b)) }), (s) => !s.noHealth),
  stockValue: byTicker((b) => valueCheck(b.candles, b.seed.fundamentals), hasPrices),
} satisfies Partial<Content>;
