// The investing diary: what a note is, how copies from two devices are merged, and the
// counts shown in the track record and the year-end recap. No browser or network code here.
// Limits match supabase/migrations/20261228100000_diary_streaks_email.sql.

export const KINDS = ["buy", "sell", "hold", "plan", "change"] as const;
export const MOODS = ["calm", "sure", "unsure", "scared", "fomo"] as const;
export const KEPT = ["yes", "partly", "no"] as const;
export type Kind = (typeof KINDS)[number];
export type Mood = (typeof MOODS)[number];
export type Kept = (typeof KEPT)[number];

export const MAX = { reason: 5000, plan: 2000, lesson: 1000, rules: 10, rule: 120 } as const;

/** What the app said about the stock and the market when the note was written. */
export interface MarketNote {
  day: string;
  changePct: number | null;
  why: string | null;
  market: string | null;
  /** Written while the site ran on sample data; never shown as real. */
  sample: boolean;
}

export interface DiaryEntry {
  id: string;
  day: string; // YYYY-MM-DD, the day it is about
  kind: Kind;
  ticker: string | null;
  reason: string;
  mood: Mood | null;
  /** "If X happens, I will Y." */
  plan: string;
  price: number | null;
  market: MarketNote | null;
  /** Looking back: did I do what I planned? */
  kept: Kept | null;
  lesson: string;
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DiaryDraft = Pick<DiaryEntry, "day" | "kind" | "ticker" | "reason" | "mood" | "plan" | "price" | "market">;

const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null => (list.includes(v as T) ? (v as T) : null);
/** Cut to length without leaving half an emoji or a NUL, which the database refuses. */
const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.replaceAll("\u0000", "").slice(0, max).replace(/[\uD800-\uDBFF]$/, "") : "";
const time = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);

/** "nvda " → "NVDA"; anything that is not a ticker → null. */
export function cleanTicker(v: unknown): string | null {
  const t = typeof v === "string" ? v.trim().toUpperCase() : "";
  return /^[A-Z0-9.-]{1,12}$/.test(t) ? t : null;
}

function cleanMarket(v: unknown): MarketNote | null {
  if (!v || typeof v !== "object") return null;
  const m = v as Partial<MarketNote>;
  if (typeof m.day !== "string") return null;
  return {
    day: m.day,
    changePct: typeof m.changePct === "number" ? m.changePct : null,
    why: typeof m.why === "string" ? m.why.slice(0, 600) : null,
    market: typeof m.market === "string" ? m.market.slice(0, 600) : null,
    sample: m.sample !== false,
  };
}

/** Read one note from storage or the server. Returns null when it is not usable. */
export function cleanEntry(raw: unknown): DiaryEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as Record<string, unknown>;
  const kind = oneOf(KINDS, e.kind);
  const createdAt = time(e.createdAt);
  const updatedAt = time(e.updatedAt);
  if (typeof e.id !== "string" || !kind || !createdAt || !updatedAt) return null;
  if (typeof e.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(e.day) || !time(e.day)?.startsWith(e.day)) return null;
  const price = Math.round(Number(e.price) * 10_000) / 10_000; // the table keeps 4 decimals
  return {
    id: e.id,
    day: e.day,
    kind,
    ticker: cleanTicker(e.ticker),
    reason: str(e.reason, MAX.reason),
    mood: oneOf(MOODS, e.mood),
    plan: str(e.plan, MAX.plan),
    price: price > 0 && price < 1e10 ? price : null,
    market: cleanMarket(e.market),
    kept: oneOf(KEPT, e.kept),
    lesson: str(e.lesson, MAX.lesson),
    deleted: e.deleted === true,
    createdAt,
    updatedAt,
  };
}

/** A deleted note keeps only its id, so other devices learn about it. The words are gone. */
export function wipe(e: DiaryEntry, now: string): DiaryEntry {
  return {
    ...e, ticker: null, reason: "", mood: null, plan: "", price: null, market: null, kept: null, lesson: "",
    deleted: true, updatedAt: now,
  };
}

/** The time of an edit: always later than the version it replaces, even if the clock is off. */
export const editTime = (previous: string, now: number) => new Date(Math.max(now, Date.parse(previous) + 1)).toISOString();

/** Newest version of every note wins. `push` is what the other side does not have yet. */
export function mergeDiary(mine: DiaryEntry[], theirs: DiaryEntry[]): { merged: DiaryEntry[]; push: DiaryEntry[] } {
  const other = new Map(theirs.map((e) => [e.id, e]));
  const push = mine.filter((e) => {
    const o = other.get(e.id);
    return !o || Date.parse(e.updatedAt) > Date.parse(o.updatedAt);
  });
  const newer = new Set(push.map((e) => e.id));
  return { merged: [...push, ...theirs.filter((e) => !newer.has(e.id))], push };
}

/** Visible notes, newest day first. */
export const visible = (all: DiaryEntry[]) =>
  all.filter((e) => !e.deleted).sort((a, b) => b.day.localeCompare(a.day) || b.createdAt.localeCompare(a.createdAt));

/** The plan that currently applies to a stock (or to everything, for null). */
export const currentPlan = (all: DiaryEntry[], ticker: string | null) =>
  visible(all).find((e) => e.ticker === ticker && e.plan.trim() !== "");

/** Notes with a plan, at least 30 days old, not looked back on yet. Oldest first. */
export function dueForReview(all: DiaryEntry[], today: string): DiaryEntry[] {
  const limit = new Date(Date.parse(`${today}T00:00:00Z`) - 30 * 86_400_000).toISOString().slice(0, 10);
  return visible(all).filter((e) => e.plan.trim() !== "" && !e.kept && e.day <= limit).reverse();
}

export interface TrackRecord {
  notes: number;
  stocks: number;
  kinds: Record<Kind, number>;
  moods: Record<Mood, number>;
  kept: Record<Kept, number>;
  /** Plans looked back on. */
  reviewed: number;
  /** Share of reviewed plans kept, 0-100, "partly" counts half. Null before the first review. */
  keptPct: number | null;
  topMood: Mood | null;
  topTicker: string | null;
  scaredSells: number;
  fomoBuys: number;
}

const zero = <T extends string>(keys: readonly T[]) => Object.fromEntries(keys.map((k) => [k, 0])) as Record<T, number>;

export function trackRecord(all: DiaryEntry[], year?: number): TrackRecord {
  const notes = visible(all).filter((e) => year === undefined || e.day.startsWith(`${year}-`));
  const kinds = zero(KINDS);
  const moods = zero(MOODS);
  const kept = zero(KEPT);
  const tickers: Record<string, number> = {};
  for (const e of notes) {
    kinds[e.kind]++;
    if (e.mood) moods[e.mood]++;
    if (e.kept) kept[e.kept]++;
    if (e.ticker) tickers[e.ticker] = (tickers[e.ticker] ?? 0) + 1;
  }
  const top = <T extends string>(r: Record<T, number>) =>
    (Object.entries(r) as [T, number][]).reduce<[T | null, number]>((a, b) => (b[1] > a[1] ? b : a), [null, 0])[0];
  const reviewed = kept.yes + kept.partly + kept.no;
  return {
    notes: notes.length,
    stocks: Object.keys(tickers).length,
    kinds,
    moods,
    kept,
    reviewed,
    keptPct: reviewed ? Math.round(((kept.yes + kept.partly / 2) / reviewed) * 100) : null,
    topMood: top(moods),
    topTicker: top(tickers),
    scaredSells: notes.filter((e) => e.kind === "sell" && e.mood === "scared").length,
    fomoBuys: notes.filter((e) => e.kind === "buy" && e.mood === "fomo").length,
  };
}

/** Notes needed before a recap says anything meaningful. */
export const RECAP_MIN = 3;
export type RecapType = "keeper" | "scared" | "fomo" | "planner" | "steady" | "writer";

/** One playful title for the year, from what was written most clearly. */
export function recapType(r: TrackRecord): RecapType {
  if (r.reviewed >= 3 && (r.keptPct ?? 0) >= 70) return "keeper";
  if (r.scaredSells >= 2 && r.scaredSells >= r.fomoBuys) return "scared";
  if (r.fomoBuys >= 2) return "fomo";
  if ((r.kinds.plan + r.kinds.change) * 2 >= r.notes) return "planner";
  if (r.topMood === "calm") return "steady";
  return "writer";
}
