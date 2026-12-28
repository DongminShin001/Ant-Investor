"use client";

// "Why I bought this": a short view of the diary, one line per ticker (the newest "buy" note).
// Shown on My stocks, in sign-up and on big-move days. The notes themselves live in lib/diary.ts.
import { useMemo } from "react";
import { visible, type DiaryEntry } from "./diary-model";
import { addEntry, deleteEntry, diaryStore, editEntry, latestBuy, useDiary } from "./diary";
import { localDay } from "./market-days";

export interface JournalEntry {
  text: string;
  /** The day it is about, YYYY-MM-DD. */
  date: string;
}

export type Journal = Record<string, JournalEntry>;

function toJournal(all: DiaryEntry[]): Journal {
  const out: Journal = {};
  for (const e of visible(all)) {
    if (e.kind === "buy" && e.ticker && e.reason && !out[e.ticker]) out[e.ticker] = { text: e.reason, date: e.day };
  }
  return out;
}

export function useJournal(): Journal {
  const all = useDiary();
  return useMemo(() => toJournal(all), [all]);
}

export function writeJournal(ticker: string, text: string) {
  const reason = text.trim();
  const old = latestBuy(diaryStore.get(), ticker);
  if (!old) {
    if (reason) addEntry({ day: localDay(new Date()), kind: "buy", ticker, reason, mood: null, plan: "", price: null, market: null });
  } else if (reason && reason !== old.reason) {
    editEntry(old.id, { reason });
  } else if (!reason && !old.plan && !old.lesson) {
    deleteEntry(old.id); // Emptied on purpose. A note with a plan is only deleted from the diary itself.
  }
}
