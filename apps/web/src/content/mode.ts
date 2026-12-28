// The one switch between sample and real data (see "Sample mode and real mode" in
// docs/ARCHITECTURE.md). Both modes share the same map, types and pages; only the store
// that src/content/index.ts reads from differs.
//
//   DATA_MODE=sample   made-up data from ./sample, with the "sample data" banner (default)
//   DATA_MODE=live     real data from Supabase; a missing piece says so, never sample data

export type DataMode = "sample" | "live";

function readMode(): DataMode {
  const mode = process.env.DATA_MODE || "sample";
  if (mode === "sample" || mode === "live") return mode;
  throw new Error(`DATA_MODE must be "sample" or "live", not "${mode}".`);
}

export const DATA_MODE = readMode();
export const IS_SAMPLE = DATA_MODE === "sample";

// The one switch for stock prices and everything calculated from them (map.json: needsPrices).
//
//   SHOW_PRICES=off   news, filings, economic numbers, quizzes and lessons only (default when live)
//   SHOW_PRICES=on    also prices, charts, weather and "why it moved" (default for sample data)
//
// Never turn it on for a public live site without a price licence: see "Launching without
// prices" in docs/ARCHITECTURE.md.
function readShowPrices(): boolean {
  const value = process.env.SHOW_PRICES;
  if (!value) return IS_SAMPLE;
  if (value === "on" || value === "off") return value === "on";
  throw new Error(`SHOW_PRICES must be "on" or "off", not "${value}".`);
}

export const SHOW_PRICES = readShowPrices();
