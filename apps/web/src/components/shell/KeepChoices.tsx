"use client";

import { useLayoutEffect } from "react";
import { setHtmlAttr } from "@/lib/html-attr";
import { MODE_KEY, THEME_KEY, UPDOWN_KEY } from "./ThemeScript";

const ATTR = { [THEME_KEY]: "data-theme", [UPDOWN_KEY]: "data-updown", [MODE_KEY]: "data-mode" };

/**
 * Switching the language replaces the whole <html> element without reloading the page, so
 * ThemeScript does not run again. This puts the saved choices back before the new page is painted.
 */
export function KeepChoices() {
  useLayoutEffect(() => {
    try {
      for (const [key, attr] of Object.entries(ATTR)) {
        const saved = localStorage.getItem(key);
        if (saved) setHtmlAttr(attr, saved);
      }
    } catch {
      // Storage blocked: nothing was saved.
    }
  }, []);
  return null;
}
