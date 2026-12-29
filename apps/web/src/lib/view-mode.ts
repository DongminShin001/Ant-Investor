"use client";

// Easy or Advanced, one choice for the whole site, saved on this device. Easy is the default.
// Both versions are in the page; the `easy:` and `adv:` variants in globals.css hide one of them,
// so pages stay static and never flash the wrong one.
import { MODE_KEY } from "@/components/shell/ThemeScript";
import { saveChoice, setHtmlAttr, useHtmlAttr } from "./html-attr";

export type Mode = "easy" | "advanced";

export const useViewMode = () => useHtmlAttr<Mode>("data-mode", "easy");

export function setViewMode(mode: Mode) {
  const value = mode === "easy" ? null : mode;
  setHtmlAttr("data-mode", value);
  saveChoice(MODE_KEY, value);
}
