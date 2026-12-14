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
