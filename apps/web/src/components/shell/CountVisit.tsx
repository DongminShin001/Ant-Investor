"use client";

import { useEffect } from "react";
import { asksNotToTrack } from "@/lib/report-crash";
import { newYorkDay, VISIT_COOKIE } from "@/lib/visits";

let asking = false;

async function countToday() {
  if (asking || document.visibilityState !== "visible" || !navigator.cookieEnabled || asksNotToTrack()) return;
  // Already counted today: most page views stop here and cost nothing.
  if (new RegExp(`${VISIT_COOKIE}=[^;]*\\.${newYorkDay(new Date())}\\.`).test(document.cookie)) return;
  asking = true;
  try {
    await fetch("/api/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  } catch {
    // Offline: the next page tries again.
  }
  asking = false;
}

/** Counts this browser once a day, also when a tab stays open overnight. */
export function CountVisit() {
  useEffect(() => {
    void countToday();
    document.addEventListener("visibilitychange", countToday);
    return () => document.removeEventListener("visibilitychange", countToday);
  }, []);
  return null;
}
