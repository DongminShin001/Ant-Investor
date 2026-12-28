// "Today's why?": one real, sourced price move a day, four possible reasons, three tries.
// Pure functions. The questions live in src/content/why-quiz.json. No imports here, so the tests and
// the shorts maker (/shorts) can load this file with plain Node.

export interface Bilingual {
  en: string;
  ko: string;
}

/** One checked event. `pct` is the day's closing move, rounded the way `source` reports it. */
export interface WhyItem {
  id: string;
  /** The trading day of the move, YYYY-MM-DD. */
  date: string;
  ticker: string;
  what: Bilingual;
  pct: number;
  answer: Bilingual;
  wrong: Bilingual[];
  /** Shown one at a time after each wrong try. */
  clues: Bilingual[];
  why: Bilingual;
  lesson: Bilingual;
  source: string;
}

/** What one visitor gets: a single question in one language. */
export interface WhyQuestion {
  n: number;
  id: string;
  date: string;
  ticker: string;
  what: string;
  pct: number;
  options: string[];
  answer: number;
  clues: string[];
  why: string;
  lesson: string;
  source: string;
}

export const WHY_TRIES = 3;
/** The day of question 1. The day changes at midnight in New York. */
const WHY_START = "2026-12-28";
const DAY_MS = 86_400_000;

/** Today's question number: 1 on the first day, one more each New York day. */
export function whyNumber(now: Date): number {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return Math.max(1, Math.round((Date.parse(day) - Date.parse(WHY_START)) / DAY_MS) + 1);
}

/** After the last question the list starts over, so add new ones before that. */
export function whyQuestion(bank: readonly WhyItem[], n: number, locale: keyof Bilingual): WhyQuestion {
  const item = bank[(n - 1) % bank.length];
  // The answer's place depends only on the id, so everyone sees the same order.
  const answer = [...item.id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % (item.wrong.length + 1);
  const options = item.wrong.map((w) => w[locale]);
  options.splice(answer, 0, item.answer[locale]);
  return {
    n,
    id: item.id,
    date: item.date,
    ticker: item.ticker,
    what: item.what[locale],
    pct: item.pct,
    options,
    answer,
    clues: item.clues.map((c) => c[locale]),
    why: item.why[locale],
    lesson: item.lesson[locale],
    source: item.source,
  };
}

export type WhyStatus = "playing" | "solved" | "missed";

export function whyStatus(picks: readonly number[], answer: number): WhyStatus {
  if (picks.includes(answer)) return "solved";
  return picks.length >= WHY_TRIES ? "missed" : "playing";
}

/** The spoiler-free result: one square per try, and nothing about the answer. */
export function whySquares(picks: readonly number[], answer: number): string {
  return picks.map((p) => (p === answer ? "🟩" : "⬜")).join("");
}
