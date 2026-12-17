// Static sample market data for the macro side of the app: big numbers, the economic
// calendar, the big-picture archive and the big-moves page. No heavy computation here,
// so client components can import it. Replaced by Supabase reads in Phase 2.
import type { Trend } from "./analysis";

// ---------- Big numbers to know ----------

export const NUMBER_KEYS = ["cpi", "coreCpi", "fed", "t10", "jobs", "payrolls", "sentiment", "vix", "usdkrw"] as const;
export type NumberKey = (typeof NUMBER_KEYS)[number];
export type NumberCategory = "prices" | "rates" | "jobs" | "economy" | "market";
export type CalendarKey = "cpi" | "fed" | "claims" | "sentiment";

export interface MacroNumber {
  key: NumberKey;
  category: NumberCategory;
  value: string;
  previous: string;
  /** Next scheduled release (ISO), or null for numbers that move every day. */
  next: string | null;
  /** Calendar event that updates this number, if it has a detail page. */
  event?: CalendarKey;
}

export const SAMPLE_NUMBERS: MacroNumber[] = [
  { key: "cpi", category: "prices", value: "2.7%", previous: "2.6%", next: "2026-12-15T13:30:00Z", event: "cpi" },
  { key: "coreCpi", category: "prices", value: "3.0%", previous: "3.0%", next: "2026-12-15T13:30:00Z", event: "cpi" },
  { key: "fed", category: "rates", value: "3.75–4.00%", previous: "3.75–4.00%", next: "2026-12-16T19:00:00Z", event: "fed" },
  { key: "t10", category: "rates", value: "4.12%", previous: "4.08%", next: null },
  { key: "jobs", category: "jobs", value: "4.2%", previous: "4.1%", next: "2027-01-08T13:30:00Z" },
  { key: "payrolls", category: "jobs", value: "+150K", previous: "+120K", next: "2027-01-08T13:30:00Z" },
  { key: "sentiment", category: "economy", value: "53.3", previous: "51.0", next: "2026-12-18T15:00:00Z", event: "sentiment" },
  { key: "vix", category: "market", value: "14.80", previous: "15.28", next: null },
  { key: "usdkrw", category: "market", value: "1,455", previous: "1,462", next: null },
];

export const NUMBER_CATEGORIES: NumberCategory[] = ["prices", "rates", "jobs", "economy", "market"];
export const DEFAULT_PINS: NumberKey[] = ["cpi", "fed", "jobs", "t10"];
export const MAX_PINS = 4;

// ---------- Economic calendar ----------

export type EventStatus = "upcoming" | "released" | "delayed";

export interface CalendarEvent {
  key: CalendarKey;
  date: string;
  impact: "high" | "medium" | "low";
  status: EventStatus;
  expected: string;
  previous: string;
  /** Result once released (this release), else null. */
  actual: string | null;
  /** The number this release updates. */
  number?: NumberKey;
  /** The previous release, so every page can show what a result looks like. */
  last: { date: string; actual: string; expected: string; previous: string; sp500Pct: number; t10: string };
}

// The sample "today" is Friday 2026-12-11, so next week's events are still upcoming.
export const SAMPLE_CALENDAR: CalendarEvent[] = [
  {
    key: "cpi", date: "2026-12-15T13:30:00Z", impact: "high", status: "upcoming", expected: "2.8%", previous: "2.7%", actual: null, number: "cpi",
    last: { date: "2026-11-12T13:30:00Z", actual: "2.7%", expected: "2.6%", previous: "2.6%", sp500Pct: -0.6, t10: "4.18%" },
  },
  {
    key: "fed", date: "2026-12-16T19:00:00Z", impact: "high", status: "upcoming", expected: "3.75–4.00%", previous: "3.75–4.00%", actual: null, number: "fed",
    last: { date: "2026-10-28T18:00:00Z", actual: "3.75–4.00%", expected: "3.75–4.00%", previous: "3.75–4.00%", sp500Pct: 0.3, t10: "4.02%" },
  },
  {
    key: "claims", date: "2026-12-17T13:30:00Z", impact: "medium", status: "upcoming", expected: "220K", previous: "216K", actual: null,
    last: { date: "2026-12-10T13:30:00Z", actual: "216K", expected: "221K", previous: "218K", sp500Pct: 0.1, t10: "4.10%" },
  },
  {
    key: "sentiment", date: "2026-12-18T15:00:00Z", impact: "low", status: "upcoming", expected: "52.0", previous: "53.3", actual: null, number: "sentiment",
    last: { date: "2026-11-20T15:00:00Z", actual: "53.3", expected: "52.5", previous: "51.0", sp500Pct: 0.2, t10: "4.09%" },
  },
];

export const CALENDAR_KEYS = SAMPLE_CALENDAR.map((e) => e.key);

// ---------- Home ----------

/** Won vs dollar today: negative = the won got stronger. */
export const SAMPLE_FX_CHANGE_PCT = -0.48;

/** Set true to preview the home page's storm banner. */
export const SAMPLE_STORM_DAY = false;

// ---------- The big picture (week / month / year) ----------

export const SAMPLE_WEEK = {
  start: "2026-12-07",
  dayPct: [0.2, 0.6, -0.3, 0.1, 0.42],
  lastWeek: { start: "2026-11-30", pct: 1.2, trend: "up" as Trend },
};

export const SAMPLE_MONTHS: { pct: number; trend: Trend; current?: boolean }[] = [
  { pct: 1.5, trend: "up", current: true },
  { pct: 2.8, trend: "up" },
  { pct: -3.1, trend: "side" },
  { pct: 1.9, trend: "up" },
];

/** S&P 500 price return by calendar year. 2022–2025 are real; 2026 is sample. */
export const YEARLY_RETURNS: { year: number; pct: number; trend: Trend; sample?: boolean }[] = [
  { year: 2022, pct: -19.4, trend: "down" },
  { year: 2023, pct: 24.2, trend: "up" },
  { year: 2024, pct: 23.3, trend: "up" },
  { year: 2025, pct: 16.4, trend: "up" },
  { year: 2026, pct: 14.1, trend: "up", sample: true },
];

// ---------- Big moves ----------

export const SAMPLE_STORM = { date: "2026-03-09", sp500Pct: -4.2, fromPeakPct: -11.8, from: "up" as Trend, to: "side" as Trend };

/** Largest S&P 500 drops (price index, rounded), newest first. Order matches the dictionary rows. */
export const PAST_DROPS = [-18.9, -25.4, -33.9, -19.8, -56.8, -49.1];
