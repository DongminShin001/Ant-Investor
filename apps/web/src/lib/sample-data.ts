import type { StockSummary } from "./types";

// Placeholder data until Phase 2 fills Supabase with real summaries.
export const SAMPLE_STOCKS: StockSummary[] = [
  {
    ticker: "NVDA",
    name: "NVIDIA",
    price: 0,
    changePct: 2.4,
    easySummary: "Sample: AI chip demand news pushed the stock up today.",
    advancedSummary:
      "Sample text. In Phase 2 this is written by the AI pipeline from price, volume and news data.",
    drivers: ["Sample driver: earnings preview", "Sample driver: sector rally"],
    sentiment: "bullish",
    updatedAt: "2026-01-01T00:00:00Z",
  },
  {
    ticker: "TSLA",
    name: "Tesla",
    price: 0,
    changePct: -1.8,
    easySummary: "Sample: delivery worries pulled the stock down.",
    advancedSummary:
      "Sample text. In Phase 2 this is written by the AI pipeline from price, volume and news data.",
    drivers: ["Sample driver: delivery estimates cut"],
    sentiment: "bearish",
    updatedAt: "2026-01-01T00:00:00Z",
  },
];
