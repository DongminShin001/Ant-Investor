"use client";

// Per-device display choices kept as data-* attributes on <html>, where the CSS reads them.
// ThemeScript puts the saved ones back before the first paint.
import { useSyncExternalStore } from "react";

/** Set or clear (null) a data-* attribute on <html>. */
export function setHtmlAttr(name: string, value: string | null) {
  const el = document.documentElement;
  if (value === null) el.removeAttribute(name);
  else el.setAttribute(name, value);
}

/** Remember a choice on this device; null forgets it. */
export function saveChoice(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage blocked (private mode): the choice still applies until reload.
  }
}

function subscribe(onChange: () => void) {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-updown", "data-mode"] });
  return () => obs.disconnect();
}

/** Read a data-* attribute of <html> as React state (server render uses the default). */
export function useHtmlAttr<T extends string>(name: string, fallback: T): T {
  return useSyncExternalStore(
    subscribe,
    () => (document.documentElement.getAttribute(name) as T | null) ?? fallback,
    () => fallback,
  );
}
