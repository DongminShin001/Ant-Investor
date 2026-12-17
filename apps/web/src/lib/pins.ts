"use client";

// Which "big numbers to know" show on the home page (up to 4). Saved on this device.
import { createLocalStore } from "./local-store";
import { DEFAULT_PINS, MAX_PINS, NUMBER_KEYS, type NumberKey } from "./market-sample";

const isKey = (v: unknown): v is NumberKey => typeof v === "string" && (NUMBER_KEYS as readonly string[]).includes(v);

const store = createLocalStore<NumberKey[]>("ant-pinned-numbers", DEFAULT_PINS, (raw) =>
  Array.isArray(raw) ? raw.filter(isKey).slice(0, MAX_PINS) : null,
);

export const usePins = store.use;

/** Pin or unpin a number. Returns false when the home page is already full. */
export function togglePin(current: NumberKey[], key: NumberKey): boolean {
  if (current.includes(key)) {
    store.set(current.filter((k) => k !== key));
    return true;
  }
  if (current.length >= MAX_PINS) return false;
  store.set([...current, key]);
  return true;
}
