// Then vs now: what markets did after the same kind of event, each line starting at 0%.
// Pure logic with no imports, so Node tests load it directly. The numbers come from
// src/content/past-markets.json, made by pipeline/ant_pipeline/past_markets.py.

/** Values at the end of every `step` months, the first one at the end of `start` (YYYY-MM). */
export interface PastSeries {
  start: string;
  step: 1 | 3;
  values: number[];
}

export interface PastEvent {
  key: string;
  /** The day it began (YYYY-MM-DD). */
  date: string;
  /** Still going on: drawn thicker, and its line stops at the newest number. */
  now?: true;
}

export interface PastPoint {
  /** Months since the starting point. */
  month: number;
  /** Change since the starting point, in percent. */
  pct: number;
}

export const PAST_TOPICS = {
  presidents: {
    months: 48,
    marks: [12, 24, 48],
    events: [
      { key: "clinton1", date: "1993-01-20" },
      { key: "bush1", date: "2001-01-20" },
      { key: "obama1", date: "2009-01-20" },
      { key: "trump1", date: "2017-01-20" },
      { key: "biden", date: "2021-01-20" },
      { key: "trump2", date: "2025-01-20", now: true },
    ],
  },
  hikes: {
    months: 24,
    marks: [6, 12, 24],
    events: [
      { key: "hike1994", date: "1994-02-04" },
      { key: "hike1999", date: "1999-06-30" },
      { key: "hike2004", date: "2004-06-30" },
      { key: "hike2015", date: "2015-12-16" },
      { key: "hike2022", date: "2022-03-16" },
      { key: "hike2026", date: "2026-09-16", now: true },
    ],
  },
  wars: {
    months: 24,
    marks: [6, 12, 24],
    events: [
      { key: "gulf", date: "1990-08-02" },
      { key: "afghanistan", date: "2001-10-07" },
      { key: "iraq", date: "2003-03-19" },
      { key: "ukraine", date: "2022-02-24" },
      { key: "iran", date: "2026-02-28", now: true },
    ],
  },
} as const satisfies Record<string, { months: number; marks: readonly number[]; events: readonly PastEvent[] }>;

export type PastTopic = keyof typeof PAST_TOPICS;
export type PastEventKey = (typeof PAST_TOPICS)[PastTopic]["events"][number]["key"];

/** Starting points for the funds, whose monthly numbers begin in late 2019. Newest first. */
export const FUND_STARTS = ["iran", "trump2", "hike2022", "ukraine"] as const satisfies readonly PastEventKey[];
export const FUND_MONTHS = 24;
export const FUND_KEYS = ["SPY", "QQQ", "XLK", "XLE", "XLF", "XLV", "XLP"] as const;
export type FundKey = (typeof FUND_KEYS)[number];

export interface PastMarkets {
  /** The day the numbers were fetched. */
  retrieved: string;
  market: PastSeries;
  oil: PastSeries;
  /** Null until the funds' reports have been fetched. */
  funds: Record<FundKey, PastSeries> | null;
}

const monthNumber = (ym: string) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1;
const lastDay = (month: number) => new Date(Date.UTC(Math.floor(month / 12), (month % 12) + 1, 0)).toISOString().slice(0, 10);

/** The last day with a number (YYYY-MM-DD). */
export const lastDate = (s: PastSeries) => lastDay(monthNumber(s.start) + (s.values.length - 1) * s.step);

/** Where the line of an event starts: the last number from before (or on) that day. -1 when there is none. */
function startIndex(s: PastSeries, date: string) {
  const first = monthNumber(s.start);
  let base = -1;
  while (base + 1 < s.values.length && lastDay(first + (base + 1) * s.step) <= date) base++;
  return base;
}

/** The day at 0% on the line of an event (YYYY-MM-DD). */
export const startDate = (s: PastSeries, date: string) => lastDay(monthNumber(s.start) + startIndex(s, date) * s.step);

/**
 * The line after an event. It starts at the last number from before (or on) the day it began, so
 * the first reaction is always included. Empty when the numbers do not reach back that far.
 */
export function lineAfter(s: PastSeries, date: string, months: number): PastPoint[] {
  const base = startIndex(s, date);
  if (base < 0) return [];
  return s.values
    .slice(base, base + Math.floor(months / s.step) + 1)
    .map((v, i) => ({ month: i * s.step, pct: (v / s.values[base] - 1) * 100 }));
}

export const valueAt = (points: readonly PastPoint[], month: number) => points.find((p) => p.month === month)?.pct;

/** In how many of the lines that reach `month` was it higher than at the start? */
export function countUp(lines: readonly (readonly PastPoint[])[], month: number) {
  const values = lines.map((l) => valueAt(l, month)).filter((v) => v !== undefined);
  return { up: values.filter((v) => v > 0).length, of: values.length };
}

/** Round grid lines that hold every value, always with 0. */
export function gridSteps(values: readonly number[]): number[] {
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200].find((s) => (high - low) / s <= 5) ?? 500;
  const from = Math.floor(low / step);
  const to = Math.max(Math.ceil(high / step), from + 1);
  return Array.from({ length: to - from + 1 }, (_, i) => (from + i) * step);
}
