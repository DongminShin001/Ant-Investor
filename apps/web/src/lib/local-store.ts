"use client";

// Tiny localStorage-backed store for small per-device choices (pinned numbers, journal).
// Same pattern as my-index.ts: useSyncExternalStore, so server render uses the fallback
// and every component on the page updates together. Moves to Supabase after sign-in.
import { useSyncExternalStore } from "react";

export function createLocalStore<T>(key: string, fallback: T, validate: (raw: unknown) => T | null) {
  let cache: T | null = null;
  const listeners = new Set<() => void>();

  const read = (): T => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return validate(JSON.parse(raw)) ?? fallback;
    } catch {
      return fallback;
    }
  };

  const snapshot = () => {
    if (cache === null) cache = read();
    return cache;
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        cache = null;
        listeners.forEach((l) => l());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  return {
    use: () => useSyncExternalStore(subscribe, snapshot, () => fallback),
    get: snapshot,
    set(value: T) {
      cache = value;
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Storage blocked (private mode): keep it for this visit only.
      }
      listeners.forEach((l) => l());
    },
  };
}
