// Shape of one stock card as the web app reads it from the cache.
// Mirrors pipeline/ant_pipeline/schemas.py (StockSummary). Keep them in sync.
export type Sentiment = "bullish" | "bearish" | "neutral";

export interface StockSummary {
  ticker: string;
  name: string;
  price: number;
  changePct: number;
  /** One sentence a beginner can read in 5 seconds. */
  easySummary: string;
  /** Longer explanation with drivers, for Advanced mode. */
  advancedSummary: string;
  drivers: string[];
  sentiment: Sentiment;
  updatedAt: string; // ISO 8601
}

/**
 * How sure we can be of an explanation, decided by where its reason comes from (never by the AI):
 * the company's own filing, a news report, or nothing but the numbers.
 */
export type Basis = "official" | "news" | "none";

/** One daily candle. `time` is a trading day, YYYY-MM-DD. */
export interface Candle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/** A big-move day with its "why it moved" summary, shown as a chart marker. */
export interface MoveEvent {
  time: string; // YYYY-MM-DD, matches a Candle
  changePct: number;
  easy: string;
  advanced: string;
  kind: import("./analysis").MoveKind;
  scope: import("./analysis").MoveScope;
  /** The signals behind this move, shown under "Why we think so". */
  checks: import("./analysis").Check[];
  /** Main news headline used, or null when there was no clear news. */
  headline: string | null;
  headlineSource: { name: string; url: string } | null;
  basis: Basis;
}
