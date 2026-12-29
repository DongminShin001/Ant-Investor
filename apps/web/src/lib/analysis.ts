// Rule-based signals behind "the big picture" and "today's move check-up".
// Pure functions of price history plus a little context. Used by the sample data; real data
// uses the same rules in pipeline/ant_pipeline/signals.py. Change both together: a pipeline
// test compares their answers.
// These describe what happened; they are never buy/sell signals.
import type { Candle } from "./types";

export type Trend = "up" | "side" | "down";

export type MoveKind =
  | "news"
  | "shortCover"
  | "oversoldBounce"
  | "trendUp"
  | "market"
  | "lowVolume"
  | "profitTaking"
  | "normal";

export type CheckStatus = "strong" | "weak" | "warn" | "neutral";

export interface Check {
  key: "volume" | "news" | "market" | "trend" | "rsi" | "short";
  status: CheckStatus;
  /** Raw numbers; the UI turns them into localized text. */
  value: number | boolean;
}

export interface MoveContext {
  hasNews: boolean;
  marketMovePct: number;
  shortInterestPct: number;
}

function sma(candles: Candle[], end: number, n: number): number | null {
  if (end + 1 < n) return null;
  let sum = 0;
  for (let i = end - n + 1; i <= end; i++) sum += candles[i].close;
  return sum / n;
}

/** Simple 14-day RSI ending at `end`. */
export function rsi(candles: Candle[], end: number, n = 14): number | null {
  if (end < n) return null;
  let gain = 0;
  let loss = 0;
  for (let i = end - n + 1; i <= end; i++) {
    const d = candles[i].close - candles[i - 1].close;
    if (d >= 0) gain += d;
    else loss -= d;
  }
  if (loss === 0) return 100;
  return 100 - 100 / (1 + gain / loss);
}

export interface BigPicture {
  trend: Trend;
  vsMa200Pct: number;
  /** Months since the price last crossed its 200-day average. */
  monthsOnSide: number;
  aboveMa200: boolean;
  low52: number;
  high52: number;
  /** 0 = at the 52-week low, 1 = at the 52-week high. */
  pos52: number;
  change1yPct: number;
}

export function bigPicture(candles: Candle[], end = candles.length - 1): BigPicture {
  const close = candles[end].close;
  const ma200 = sma(candles, end, 200) ?? close;
  const ma50 = sma(candles, end, 50) ?? close;
  const above = close >= ma200;
  const trend: Trend = above && ma50 > ma200 ? "up" : !above && ma50 < ma200 ? "down" : "side";

  let days = 0;
  for (let i = end; i >= 199; i--) {
    const m = sma(candles, i, 200)!;
    if (candles[i].close >= m !== above) break;
    days++;
  }

  const year = candles.slice(Math.max(0, end - 251), end + 1);
  const low52 = Math.min(...year.map((c) => c.low));
  const high52 = Math.max(...year.map((c) => c.high));
  return {
    trend,
    vsMa200Pct: (close / ma200 - 1) * 100,
    monthsOnSide: Math.floor(days / 21),
    aboveMa200: above,
    low52,
    high52,
    pos52: high52 > low52 ? (close - low52) / (high52 - low52) : 0.5,
    change1yPct: (close / year[0].close - 1) * 100,
  };
}

/** Was it the whole market, or this stock? Asked before any reason is given. Same rule as `move_scope` in signals.py. */
export type MoveScope = "market" | "both" | "stock" | "small";

export function moveScope(pct: number, market: number): MoveScope {
  const sameWay = Math.sign(market) === Math.sign(pct);
  const beyond = Math.abs(pct - market);
  if (sameWay && Math.abs(market) >= 1 && beyond < Math.abs(market)) return "market";
  if (Math.abs(pct) < 1 && beyond < 1) return "small";
  if (sameWay && Math.abs(market) >= 0.5) return beyond < Math.abs(market) ? "market" : "both";
  return "stock";
}

/** Check-up for the move on day `i` (compared with the days before it). */
export function diagnose(candles: Candle[], i: number, ctx: MoveContext): { kind: MoveKind; scope: MoveScope; checks: Check[] } {
  const pct = (candles[i].close / candles[i - 1].close - 1) * 100;
  const avgVol = candles.slice(Math.max(0, i - 20), i).reduce((s, c) => s + c.volume, 0) / Math.min(20, i);
  const volRatio = candles[i].volume / avgVol;
  const rsiBefore = rsi(candles, i - 1) ?? 50;
  const bp = bigPicture(candles, i - 1);
  const up = pct > 0;
  const sameDirAsMarket = Math.sign(ctx.marketMovePct) === Math.sign(pct);

  let kind: MoveKind;
  if (Math.abs(ctx.marketMovePct) >= 1 && sameDirAsMarket && Math.abs(pct) < 2 * Math.abs(ctx.marketMovePct)) kind = "market";
  else if (up && ctx.shortInterestPct >= 10 && volRatio >= 2 && !ctx.hasNews) kind = "shortCover";
  else if (up && rsiBefore < 30 && !ctx.hasNews) kind = "oversoldBounce";
  else if (!up && rsiBefore > 70 && !ctx.hasNews) kind = "profitTaking";
  // "normal" tells readers there was no news, so a day with news must never end up there.
  else if (ctx.hasNews && volRatio >= 0.8) kind = "news";
  else if (up && volRatio >= 1.5 && bp.trend === "up") kind = "trendUp";
  else if (volRatio < 0.8) kind = "lowVolume";
  else if (!up && bp.trend === "up" && volRatio >= 1.5) kind = "profitTaking";
  else kind = "normal";

  const checks: Check[] = [
    { key: "volume", value: volRatio, status: volRatio >= 1.5 ? "strong" : volRatio < 0.8 ? "weak" : "neutral" },
    { key: "news", value: ctx.hasNews, status: ctx.hasNews ? "strong" : "neutral" },
    { key: "market", value: ctx.marketMovePct, status: Math.abs(ctx.marketMovePct) >= 1 ? "warn" : "neutral" },
    { key: "trend", value: bp.aboveMa200, status: bp.aboveMa200 ? "strong" : "weak" },
    { key: "rsi", value: rsiBefore, status: rsiBefore > 70 || rsiBefore < 30 ? "warn" : "neutral" },
    { key: "short", value: ctx.shortInterestPct, status: ctx.shortInterestPct >= 10 ? "warn" : "neutral" },
  ];
  return { kind, scope: moveScope(pct, ctx.marketMovePct), checks };
}

// ---------- Long-term value and company health ----------

export type ValueLevel = "cheap" | "usual" | "pricey";

export interface ValueCheck {
  level: ValueLevel;
  vsAvg1yPct: number;
  fromHighPct: number;
  pe: number;
  peAvg5y: number;
}

/** Price compared with the company's own history. Descriptive only, never "buy now". */
export function valueCheck(candles: Candle[], f: Pick<ValueCheck, "pe" | "peAvg5y">): ValueCheck {
  const year = candles.slice(-252);
  const close = candles[candles.length - 1].close;
  const avg = year.reduce((s, c) => s + c.close, 0) / year.length;
  const high = Math.max(...year.map((c) => c.high));
  const peGap = f.pe / f.peAvg5y - 1;
  const priceGap = close / avg - 1;
  // Both P/E and price vs average must agree for a non-"usual" label.
  const level: ValueLevel =
    peGap <= -0.1 && priceGap <= 0.05 ? "cheap" : peGap >= 0.15 && priceGap >= 0.1 ? "pricey" : "usual";
  return { level, vsAvg1yPct: priceGap * 100, fromHighPct: (close / high - 1) * 100, pe: f.pe, peAvg5y: f.peAvg5y };
}

export type HealthStatus = "good" | "ok" | "weak";

export type HealthCheck = Record<"growth" | "margin" | "debt", { value: number; status: HealthStatus }>;

/** A company's own numbers in dollars, from its newest report. Money in and out covers 12 months. */
export interface CompanyReport {
  periodEnd: string; // YYYY-MM-DD
  filedAt: string; // YYYY-MM-DD
  form: "10-K" | "10-Q";
  url: string;
  revenue: number;
  /** The 12 months before. */
  revenueBefore: number;
  /** Profit from the business itself, before interest, taxes and gains on investments. */
  operatingIncome: number;
  /** Loans and bonds, or everything the company owes when `owedIsEverything`. */
  owed: number;
  /** The report lists no loans, so `owed` is all liabilities. */
  owedIsEverything: boolean;
  equity: number;
}

/** Where "good" and "ok" start. The same for every company; shown on the page. */
export const HEALTH_LIMITS = {
  growth: { good: 10, ok: 0 },
  margin: { good: 15, ok: 5 },
  debt: { good: 0.5, ok: 1.5 },
} as const;

export function health(r: CompanyReport): HealthCheck {
  const { growth, margin, debt } = HEALTH_LIMITS;
  const grade = (value: number, good: boolean, ok: boolean) => ({ value, status: good ? "good" : ok ? "ok" : "weak" }) as const;
  const grown = (r.revenue / r.revenueBefore - 1) * 100;
  const kept = (r.operatingIncome / r.revenue) * 100;
  const owed = r.owed / r.equity;
  return {
    growth: grade(grown, grown >= growth.good, grown >= growth.ok),
    margin: grade(kept, kept >= margin.good, kept >= margin.ok),
    debt: grade(owed, owed <= debt.good, owed <= debt.ok),
  };
}
