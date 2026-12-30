// The shape of every piece of content that changes over time. Each key has one row in
// map.json saying where it shows, who makes it and how often.
import type { BigPicture, Check, CompanyReport, HealthCheck, MoveKind, MoveScope, Trend, ValueCheck } from "@/lib/analysis";
import type { CalendarKey, NumberCategory, NumberKey } from "@/lib/numbers";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { Basis, Candle } from "@/lib/types";

export type ByTicker<T> = Record<string, T>;

export interface Ticker {
  ticker: string;
  name: string;
  sector: keyof Dictionary["sectors"];
  /** Why this company has no `stockHealth`, or nothing when it should have one. */
  noHealth?: keyof Dictionary["health"]["noHealth"] | null;
}

/** Why a stock moved on one day. Words only: the move type and its evidence are `stockMoveType`. */
export interface StockWhy {
  time: string; // YYYY-MM-DD
  easy: string;
  advanced: string;
  /** Main news headline used, or null when there was no clear news. */
  headline: string | null;
  headlineSource: { name: string; url: string } | null;
  basis: Basis;
}

/** One company filing with the SEC. The site explains `form` and `items` in fixed plain words. */
export interface Filing {
  form: "8-K" | "10-K" | "10-Q" | "DEF 14A";
  /** 8-K item numbers such as "2.02"; empty for other forms. */
  items: string[];
  filedAt: string; // ISO 8601
  url: string;
}

/** News titles about one company, or about the US economy, for one market day. */
export interface DayHeadlines {
  day: string; // YYYY-MM-DD
  /** The most important first. Empty = we looked and found none. */
  items: { title: string; source: string; url: string; publishedAt: string }[];
}

/** One week of the accuracy report. Counts are of randomly picked explanations a person checked. */
export interface AccuracyWeek {
  start: string; // Monday, YYYY-MM-DD
  right: number;
  partly: number;
  wrong: number;
  /** Nobody can tell what moved the price that day. */
  unclear: number;
  /** "This looks wrong" reports from readers about that week. */
  reports: number;
}

/** An explanation we got wrong and replaced. */
export interface Correction {
  ticker: string;
  time: string; // the explained day, YYYY-MM-DD
  said: string;
  fixed: string;
  correctedAt: string; // YYYY-MM-DD
}

export interface StockMoveType {
  time: string; // YYYY-MM-DD
  changePct: number;
  kind: MoveKind;
  scope: MoveScope;
  checks: Check[];
}

export interface IndexQuote {
  key: keyof Dictionary["labels"]["indices"];
  value: number;
  changePct: number;
}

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

/** A big economic report: when it comes out next, and how the last one turned out. */
export interface CalendarEvent {
  key: CalendarKey;
  impact: "high" | "medium" | "low";
  next: string; // ISO 8601
  last: {
    date: string; // ISO 8601
    /** Empty when the numbers are not on our site, or not out yet. */
    results: { number: NumberKey; value: string; before: string }[];
  } | null;
}

/** Ant Mood Meter: how calm the markets are compared with the past five years. */
export interface Mood {
  date: string; // YYYY-MM-DD
  /** 0 = very nervous, 100 = very calm: the share of days that were more nervous. */
  score: number;
  /** The same score a week earlier. */
  weekAgo: number;
  /** The official stress index behind it. 0 is normal, above 0 is more nervous. */
  stress: number;
  /** What adds to the stress index (above 0) or takes from it (below 0). */
  parts: { key: "credit" | "stocks" | "safeAssets" | "funding" | "swings"; value: number }[];
}

/** A sentence about one day. Pages only show it next to that same day's numbers. */
export interface DayText {
  date: string; // YYYY-MM-DD
  text: string;
}

/** How one update job is doing. Written by the pipeline after every run. */
export interface JobStatus {
  key: "prices" | "market" | "numbers" | "news" | "filings" | "health" | "why";
  /** off = not switched on yet. Lateness is not stored: the page compares `dueBy` with the clock. */
  state: "ok" | "partial" | "failed" | "off";
  lastTry: string;
  lastSuccess: string | null;
  /** The trading day its data is about. */
  day: string | null;
  /** New data should be here by then. */
  dueBy: string | null;
  /** Parts that are not up to date, e.g. tickers. */
  failed: string[];
}

export interface DataProblem {
  job: JobStatus["key"];
  start: string;
  /** Null while it is still going on. */
  end: string | null;
  failed: string[];
}

export interface Content {
  tickers: Ticker[];
  stockPrices: ByTicker<{ price: number; changePct: number }>;
  stockHistory: ByTicker<Candle[]>;
  /** Newest first; [0] is the latest trading day. */
  stockWhy: ByTicker<StockWhy[]>;
  /** Newest first; [0] is the latest trading day. */
  stockMoveType: ByTicker<StockMoveType[]>;
  stockWeather: ByTicker<BigPicture>;
  /** From the company's own reports, so it needs no prices. */
  stockHealth: ByTicker<CompanyReport & HealthCheck>;
  stockValue: ByTicker<ValueCheck>;

  /** Newest first. */
  stockFilings: ByTicker<Filing[]>;
  stockHeadlines: ByTicker<DayHeadlines>;
  /** What the news said, without a word about the price. Newest first, only days with news. */
  stockNews: ByTicker<StockWhy[]>;
  /** Newest first. */
  accuracyWeeks: AccuracyWeek[];
  /** Newest first. */
  corrections: Correction[];

  indices: IndexQuote[];
  marketHistory: { days: string[]; closes: number[] };
  marketWeather: { date: string; trend: Trend; aboveMa200: boolean; monthsOnSide: number };
  marketSentence: DayText;
  marketHeadlines: DayHeadlines;
  /** What the news about the US economy said. */
  marketNews: DayText;
  weekTakeaways: string[];
  mood: Mood;

  numbers: MacroNumber[];
  /** A note about the latest reading, for numbers whose fixed note is not enough. */
  numberNotes: Partial<Record<NumberKey, string>>;
  /** The soonest first. */
  calendar: CalendarEvent[];

  weekMoves: {
    /** Monday of the week, even when it is a holiday. */
    start: string;
    days: { date: string; pct: number }[];
    lastWeek: { start: string; pct: number; trend: Trend };
  };
  /** Day lines are keyed by date (YYYY-MM-DD) so a line can never land on the wrong day. */
  weekLines: { days: Record<string, string>; lastWeek: string[] };
  /** Newest first; [0] is the month in progress. */
  monthMoves: { month: string; pct: number; trend: Trend }[];
  /** Keyed by month (YYYY-MM). */
  monthLines: Record<string, string>;
  yearMove: { year: number; pct: number; trend: Trend };
  yearLine: { year: number; text: string };

  bigMove: {
    /** Show the banner on the home page. */
    active: boolean;
    date: string;
    sp500Pct: number;
    fromPeakPct: number;
    from: Trend;
    to: Trend;
  };
  bigMoveSentence: DayText;

  dataStatus: { jobs: JobStatus[]; problems: DataProblem[] };
}

export interface Piece<K extends keyof Content> {
  value: Content[K];
  updatedAt: string; // ISO 8601
}
