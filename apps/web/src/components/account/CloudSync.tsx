"use client";

import { useEffect } from "react";
import { startCloud } from "@/lib/cloud";
import { markToday } from "@/lib/streak";

/** Keeps the diary in sync on every page, only for people who signed in on this device. */
export function CloudSync() {
  useEffect(() => {
    void startCloud();
  }, []);
  return null;
}

/** Put on pages that count as showing up today (reading a "why", finishing a quiz). */
export function MarkToday() {
  useEffect(() => markToday(), []);
  return null;
}
