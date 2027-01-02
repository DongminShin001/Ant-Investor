// Which companies to compare, and which difference matters most. Rules only: no AI picks or writes these.
// Type-only import, so Node tests can load this file directly.
import type { CompanyReport, HealthCheck } from "./analysis";

export type Factor = keyof HealthCheck;
type Report = HealthCheck & Pick<CompanyReport, "owedIsEverything">;

export const FACTORS = ["growth", "margin", "debt"] as const satisfies readonly Factor[];

/** Companies in the same business, by hand. A company's own group is the first one that lists it. */
export const PEER_GROUPS = {
  chips: ["NVDA", "AVGO", "AMD", "MU", "INTC"],
  bigTech: ["AAPL", "MSFT", "GOOGL", "AMZN", "META"],
  software: ["ORCL", "PLTR", "MSFT"],
  stores: ["WMT", "COST", "AMZN"],
  shows: ["NFLX", "DIS"],
  cards: ["V", "MA"],
} as const;

export type PeerGroup = keyof typeof PEER_GROUPS;

/** Smaller differences than these (points, points, dollars per $1) count as "about the same". */
const SAME = { growth: 1, margin: 1, debt: 0.05 } as const;
/** The least a normal difference can be, so a group of near twins doesn't turn a small gap into a big one. */
const LEAST_SPREAD = { growth: 5, margin: 5, debt: 0.25 } as const;
/** Fewer companies than this say nothing about what is normal. */
const MIN_ALL = 5;

export type Place = "top" | "above" | "same" | "below" | "bottom";

export interface Comparison {
  factor: Factor;
  /** This company's number and the middle one of the others. */
  value: number;
  middle: number;
  place: Place;
  /** Everyone in a group, highest first; empty when compared with every company we follow. */
  rows: { ticker: string; value: number }[];
  /** How many companies, this one included. */
  of: number;
}

export interface PeerComparison {
  group: PeerGroup | "all";
  /** The biggest difference first. */
  factors: Comparison[];
}

const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

/** How far companies usually are from the middle. One extreme company doesn't change it much. */
function usualGap(values: number[], factor: Factor) {
  const mid = median(values);
  return Math.max(LEAST_SPREAD[factor], median(values.map((v) => Math.abs(v - mid))));
}

function placeOf(value: number, others: number[], factor: Factor): Place {
  const middle = median(others);
  if (Math.abs(value - middle) < SAME[factor]) return "same";
  if (others.every((o) => value > o)) return "top";
  if (others.every((o) => value < o)) return "bottom";
  return value > middle ? "above" : "below";
}

/**
 * Compare a company with others in the same business, or with every company we follow when it has
 * none. The factor where it differs most from them, measured against how much companies usually
 * differ, comes first. Null when it has no report numbers or there is nobody to compare it with.
 */
export function comparePeers(ticker: string, reports: Readonly<Record<string, Report>>): PeerComparison | null {
  const own = reports[ticker];
  if (!own) return null;
  const everyone = Object.keys(reports).filter((t) => t !== ticker);
  const group = (Object.keys(PEER_GROUPS) as PeerGroup[]).find((g) => (PEER_GROUPS[g] as readonly string[]).includes(ticker));
  const inGroup = group ? PEER_GROUPS[group].filter((t) => t !== ticker && reports[t]) : [];
  const useGroup = group && inGroup.length > 0;
  if (!useGroup && everyone.length + 1 < MIN_ALL) return null;

  const factors = FACTORS.flatMap((factor) => {
    // Loans alone and everything a company owes are different numbers.
    const alike = (t: string) => factor !== "debt" || reports[t].owedIsEverything === own.owedIsEverything;
    const others = (useGroup ? inGroup : everyone).filter(alike);
    if (others.length === 0 || (!useGroup && others.length + 1 < MIN_ALL)) return [];
    const number = (t: string) => reports[t][factor].value;
    const value = number(ticker);
    const values = others.map(number);
    const middle = median(values);
    const gap = Math.abs(value - middle) / usualGap([...everyone.filter(alike), ticker].map(number), factor);
    const rows = useGroup ? [ticker, ...others].map((t) => ({ ticker: t, value: number(t) })).sort((a, b) => b.value - a.value) : [];
    return [{ gap, comparison: { factor, value, middle, place: placeOf(value, values, factor), rows, of: others.length + 1 } }];
  });
  if (factors.length === 0) return null;
  // `sort` keeps the order of FACTORS for equal gaps.
  return { group: useGroup ? group : "all", factors: factors.sort((a, b) => b.gap - a.gap).map((f) => f.comparison) };
}
