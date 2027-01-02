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
  cuts: {
    months: 24,
    marks: [6, 12, 24],
    events: [
      { key: "cut1995", date: "1995-07-06" },
      { key: "cut2001", date: "2001-01-03" },
      { key: "cut2007", date: "2007-09-18" },
      { key: "cut2019", date: "2019-07-31" },
      { key: "cut2024", date: "2024-09-18" },
    ],
  },
  // The month after the economy's peak, as dated by the National Bureau of Economic Research.
  recessions: {
    months: 24,
    marks: [6, 12, 24],
    events: [
      { key: "rec1990", date: "1990-08-01" },
      { key: "rec2001", date: "2001-04-01" },
      { key: "rec2008", date: "2008-01-01" },
      { key: "rec2020", date: "2020-03-01" },
    ],
  },
} as const satisfies Record<string, { months: number; marks: readonly number[]; events: readonly PastEvent[] }>;

export type PastTopic = keyof typeof PAST_TOPICS;
export type PastEventKey = (typeof PAST_TOPICS)[PastTopic]["events"][number]["key"];

/** Starting points for the funds, whose monthly numbers begin in mid-2019. The first one is chosen when the page opens. */
export const FUND_STARTS = ["trump2", "iran", "cut2024", "hike2022", "ukraine", "rec2020"] as const satisfies readonly PastEventKey[];
export const FUND_MONTHS = 24;
export const FUND_KEYS = ["SPY", "QQQ", "XLK", "XLE", "XLF", "XLV", "XLP"] as const;
export type FundKey = (typeof FUND_KEYS)[number];

export interface PastMarkets {
  /** The day the numbers were fetched. */
  retrieved: string;
  market: PastSeries;
  oil: PastSeries;
  /** Monthly returns the funds reported to the SEC. */
  funds: Record<FundKey, PastSeries>;
  /** The Fed's rate, monthly average. */
  rate: FactSeries;
  /** Yearly inflation and unemployment. Missing until the first download from BLS. */
  inflation?: FactSeries;
  jobless?: FactSeries;
}

/** Monthly numbers in percent; null for a month the agency never published. */
export interface FactSeries extends Omit<PastSeries, "values"> {
  values: (number | null)[];
}

export const FACT_KEYS = ["inflation", "jobless", "rate", "oilYear"] as const;
/** What the economy looked like at one moment. `oilYear` is the change in oil prices over the year before. */
export type PastFacts = Record<(typeof FACT_KEYS)[number], number | null>;

const monthNumber = (ym: string) => Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1;
const lastDay = (month: number) => new Date(Date.UTC(Math.floor(month / 12), (month % 12) + 1, 0)).toISOString().slice(0, 10);

/** The last day with a number (YYYY-MM-DD). */
export const lastDate = (s: PastSeries) => lastDay(monthNumber(s.start) + (s.values.length - 1) * s.step);

/** Where the line of an event starts: the last number from before (or on) that day. -1 when there is none. */
function startIndex(s: PastSeries | FactSeries, date: string) {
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

/** The economy in the last full month before an event, or in the newest month without a date. */
export function factsAt(past: PastMarkets, date?: string): PastFacts {
  const at = (s?: FactSeries) => {
    if (!s) return null;
    return date ? (s.values[startIndex(s, date)] ?? null) : (s.values.findLast((v) => v !== null) ?? null);
  };
  const month = date ? startIndex(past.oil, date) : past.oil.values.length - 1;
  const [now, before] = [past.oil.values[month], past.oil.values[month - 12]];
  return { inflation: at(past.inflation), jobless: at(past.jobless), rate: at(past.rate), oilYear: before ? (now / before - 1) * 100 : null };
}

const COMPARED = ["inflation", "jobless", "rate"] as const;

/**
 * The past event whose economy looked most like the one of `now`: the smallest total difference in
 * inflation, unemployment and the Fed's rate, each measured against how much it usually varies.
 * It says nothing about what stocks do next. Null when a number is missing.
 */
export function closestEvent(past: PastMarkets, events: readonly PastEvent[]): { now: PastEvent; then: PastEvent } | null {
  const now = events.find((e) => e.now);
  if (!now) return null;
  const mine = factsAt(past, now.date);
  const distance = (e: PastEvent) => {
    const theirs = factsAt(past, e.date);
    return COMPARED.reduce((sum, key) => {
      const all = (past[key]?.values ?? []).filter((v) => v !== null);
      const mean = all.reduce((a, b) => a + b, 0) / all.length;
      const spread = Math.sqrt(all.reduce((a, b) => a + (b - mean) ** 2, 0) / all.length);
      const [a, b] = [mine[key], theirs[key]];
      return a === null || b === null ? NaN : sum + Math.abs(a - b) / spread;
    }, 0);
  };
  const others = events.filter((e) => !e.now).map((e) => ({ e, d: distance(e) }));
  if (others.some(({ d }) => Number.isNaN(d))) return null;
  return { now, then: others.reduce((best, o) => (o.d < best.d ? o : best)).e };
}

/** Words in a news title that mean the past has something to say. Checked in this order. */
const IN_THE_NEWS: [PastTopic | "oil", RegExp][] = [
  ["wars", /\b(?<!(?:price|trade|tariff|culture|bidding|talent|chip|streaming|star) )wars?\b(?! chest)|\b(invasion|invades?|airstrikes?|ceasefire|cease-fire)\b/i],
  ["oil", /\b(oil|crude|opec)\b(?=.*\b(prices?|jumps?|surges?|soars?|spikes?|falls?|drops?|rises?|climbs?|sinks?|barrel)\b)/i],
  ["recessions", /\brecession\b/i],
  ["cuts", /\b(fed|fomc|powell|warsh)\b.*\b(rate cuts?|cuts? (interest )?rates?|cutting rates|lowers? rates?)\b/i],
  ["hikes", /\b(fed|fomc|powell|warsh)\b.*\b(rate (hikes?|increases?)|(raises?|raising|hikes?) (interest )?rates?)\b/i],
];

/** Only the day's biggest stories count: one war story far down the list must not decide the page. */
const TOP_STORIES = 3;

/**
 * The past comparison that fits today's news, or null. `titles` has the most important first: the
 * first title that fits wins, and a title that fits two topics gets the one listed first above.
 */
export function topicInNews(titles: readonly string[]): PastTopic | "oil" | null {
  for (const title of titles.slice(0, TOP_STORIES)) {
    const fits = IN_THE_NEWS.find(([, words]) => words.test(title));
    if (fits) return fits[0];
  }
  return null;
}
