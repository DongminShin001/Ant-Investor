"use client";

// Investing journal: "why I bought this", one short note per ticker.
// Shown back on big-move days. Saved on this device until sign-in.
import { createLocalStore } from "./local-store";

export interface JournalEntry {
  text: string;
  /** ISO date the note was last written. */
  date: string;
}

export type Journal = Record<string, JournalEntry>;

const EMPTY: Journal = {};

const store = createLocalStore<Journal>("ant-journal", EMPTY, (raw) => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: Journal = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const e = v as Partial<JournalEntry> | null;
    if (e && typeof e.text === "string" && typeof e.date === "string") out[k] = { text: e.text, date: e.date };
  }
  return out;
});

export const useJournal = store.use;

export function writeJournal(ticker: string, text: string) {
  const next = { ...store.get() };
  const clean = text.trim().slice(0, 500);
  if (clean) next[ticker] = { text: clean, date: new Date().toISOString() };
  else delete next[ticker];
  store.set(next);
}
