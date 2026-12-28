"use client";

// "My index": the user's own basket of stocks, equally weighted.
// Stored on this device; after sign-in, lib/cloud.ts keeps it in the account too.
import { useSyncExternalStore } from "react";

const KEY = "ant-my-index";
export const FREE_LIMIT = 5;

const EMPTY: string[] = [];
let cache: string[] | null = null;
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((t): t is string => typeof t === "string") : [];
  } catch {
    return [];
  }
}

function snapshot(): string[] {
  if (cache === null) cache = read();
  return cache;
}

function notify() {
  listeners.forEach((l) => l());
}

export function subscribeMyIndex(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      notify();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Tickers in my index (empty during server render). */
export function useMyIndex(): string[] {
  return useSyncExternalStore(subscribeMyIndex, snapshot, () => EMPTY);
}

/** The same list outside React. */
export const getMyIndex = snapshot;

export function setMyIndex(tickers: string[]) {
  cache = tickers;
  try {
    localStorage.setItem(KEY, JSON.stringify(tickers));
  } catch {
    // Storage blocked: keep it for this visit only.
  }
  notify();
}

export function toggleInIndex(current: string[], ticker: string): boolean {
  if (current.includes(ticker)) {
    setMyIndex(current.filter((t) => t !== ticker));
    return true;
  }
  if (current.length >= FREE_LIMIT) return false;
  setMyIndex([...current, ticker]);
  return true;
}
