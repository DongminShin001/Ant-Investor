// Market history that no longer changes. The words for it are in the dictionaries.
import type { Trend } from "./analysis";

/** S&P 500 price return by calendar year. The current year comes from src/content. */
export const PAST_YEARS = [
  { year: 2022, pct: -19.4, trend: "down" },
  { year: 2023, pct: 24.2, trend: "up" },
  { year: 2024, pct: 23.3, trend: "up" },
  { year: 2025, pct: 16.4, trend: "up" },
] as const satisfies readonly { year: number; pct: number; trend: Trend }[];

/** Largest S&P 500 drops (price index, rounded), newest first. Order matches the dictionary rows. */
export const PAST_DROPS = [-18.9, -25.4, -33.9, -19.8, -56.8, -49.1];
