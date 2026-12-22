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
