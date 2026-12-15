"use client";

import { useEffect, useState } from "react";

/** Theme colors for canvas charts, read from the CSS variables in globals.css. */
export function readChartColors() {
  const s = getComputedStyle(document.documentElement);
  const v = (name: string) => s.getPropertyValue(name).trim();
  return {
    background: v("--panel"),
    grid: v("--grid"),
    text: v("--muted"),
    border: v("--border"),
    up: v("--up"),
    down: v("--down"),
    accent: v("--accent"),
  };
}

export type ChartColors = ReturnType<typeof readChartColors>;

/** #rrggbb -> rgba() with the given alpha. */
export function withAlpha(hex: string, alpha: number): string {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return hex;
  return `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}, ${alpha})`;
}

/** Current chart colors; updates when the theme or up/down setting changes. */
export function useChartColors(): ChartColors | null {
  const [colors, setColors] = useState<ChartColors | null>(null);
  useEffect(() => {
    const update = () => setColors(readChartColors());
    update();
    const obs = new MutationObserver(update);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-updown"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", update);
    return () => {
      obs.disconnect();
      mq.removeEventListener("change", update);
    };
  }, []);
  return colors;
}
