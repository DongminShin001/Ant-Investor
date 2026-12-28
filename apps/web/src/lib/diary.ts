"use client";

// The diary on this device. Works without an account; lib/cloud.ts syncs it after sign-in.
import { cleanEntry, editTime, MAX, visible, wipe, type DiaryDraft, type DiaryEntry } from "./diary-model";
import { createLocalStore } from "./local-store";
import { localDay } from "./market-days";
import { markToday } from "./streak";

const EMPTY: DiaryEntry[] = [];

const newId = () => {
  if (crypto.randomUUID) return crypto.randomUUID();
  // randomUUID needs https; this keeps a phone on the local dev server working.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

/** Notes from the first version ("why I bought", one per stock) become diary entries. */
function fromOldJournal(): DiaryEntry[] {
  const raw = JSON.parse(localStorage.getItem("ant-journal") ?? "null") as Record<string, { text?: string; date?: string }> | null;
  return Object.entries(raw ?? {}).flatMap(([ticker, e]) => {
    const at = new Date(e?.date ?? NaN);
    if (!e?.text || Number.isNaN(at.getTime())) return [];
    const iso = at.toISOString();
    return cleanEntry({ id: newId(), day: localDay(at), kind: "buy", ticker, reason: e.text, createdAt: iso, updatedAt: iso }) ?? [];
  });
}

export const diaryStore = createLocalStore<DiaryEntry[]>(
  "ant-diary",
  EMPTY,
  (raw) => (Array.isArray(raw) ? raw.flatMap((e) => cleanEntry(e) ?? []) : null),
  fromOldJournal,
);

export const useDiary = diaryStore.use;

/** Save a new note. Returns false when the browser could not store it. */
export function addEntry(draft: DiaryDraft): boolean {
  const now = new Date().toISOString();
  const entry = cleanEntry({ ...draft, reason: draft.reason.trim(), plan: draft.plan.trim(), id: newId(), createdAt: now, updatedAt: now });
  if (!entry) return false;
  markToday();
  return diaryStore.set([...diaryStore.get(), entry]);
}

export function editEntry(id: string, change: Partial<DiaryDraft & Pick<DiaryEntry, "kept" | "lesson">>): boolean {
  return diaryStore.set(
    diaryStore.get().map((e) => (e.id === id ? (cleanEntry({ ...e, ...change, updatedAt: editTime(e.updatedAt, Date.now()) }) ?? e) : e)),
  );
}

export function deleteEntry(id: string) {
  diaryStore.set(diaryStore.get().map((e) => (e.id === id ? wipe(e, editTime(e.updatedAt, Date.now())) : e)));
}

/** "My rules": the few lines I want to read before every decision. */
export const cleanRules = (raw: unknown): string[] =>
  Array.isArray(raw)
    ? [...new Set(raw.flatMap((r) => (typeof r === "string" && r.trim() ? [r.trim().slice(0, MAX.rule)] : [])))].slice(0, MAX.rules)
    : [];

const NO_RULES: string[] = [];
export const rulesStore = createLocalStore<string[]>("ant-rules", NO_RULES, cleanRules);
export const useRules = rulesStore.use;
export const setRules = (rules: string[]) => rulesStore.set(cleanRules(rules));

/** The newest "why I bought" note for a stock. */
export const latestBuy = (all: DiaryEntry[], ticker: string) => visible(all).find((e) => e.ticker === ticker && e.kind === "buy");
