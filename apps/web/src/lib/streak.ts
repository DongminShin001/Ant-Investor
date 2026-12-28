"use client";

// Days I showed up: read why a stock moved, wrote in the diary or did a quiz.
// Never buying or selling, so the streak cannot push anyone to trade.
import { useSyncExternalStore } from "react";
import { createLocalStore } from "./local-store";
import { localDay } from "./market-days";

const EMPTY: string[] = [];

export const cleanDays = (raw: unknown): string[] =>
  Array.isArray(raw)
    ? [...new Set(raw.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort().slice(-1000)
    : [];

export const daysStore = createLocalStore<string[]>("ant-days", EMPTY, cleanDays);
export const useDays = daysStore.use;

/** Count today. Call it from an event or effect, never while rendering. */
export function markToday() {
  const today = localDay(new Date());
  const days = daysStore.get();
  if (!days.includes(today)) daysStore.set(cleanDays([...days, today]));
}

function subscribeToday(onChange: () => void) {
  const check = () => document.visibilityState === "visible" && onChange();
  document.addEventListener("visibilitychange", check);
  return () => document.removeEventListener("visibilitychange", check);
}

/** Today in the reader's time zone, or null while the page is still server HTML. */
export const useToday = (): string | null => useSyncExternalStore(subscribeToday, () => localDay(new Date()), () => null);
