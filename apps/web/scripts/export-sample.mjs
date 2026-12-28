// Writes the sample content as database rows, the way the pipeline would publish it.
//
//   npm run sample:export            update the pipeline's test fixture (short price history)
//   npm run sample:check             fail if that fixture is out of date (CI)
//   node scripts/export-sample.mjs --full out.json    everything, to fill a test database
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

const src = new URL("../src/", import.meta.url);
// The app's imports have no file endings and use "@/": resolve them the way Next.js does.
registerHooks({
  resolve(spec, context, next) {
    if (!spec.startsWith("@/") && !spec.startsWith(".")) return next(spec, context);
    const base = spec.startsWith("@/") ? new URL(spec.slice(2), src) : new URL(spec, context.parentURL);
    const end = ["", ".ts", "/index.ts"].find((e) => /\.\w+$/.test(base.pathname + e) && existsSync(fileURLToPath(base.href + e)));
    return next(base.href + (end ?? ""), context);
  },
});

const { readSample } = await import(new URL("content/sample/index.ts", src).href);
const map = JSON.parse(readFileSync(new URL("content/map.json", src), "utf8"));
const [mode, out] = process.argv.slice(2);
const full = mode === "--full";
const HISTORY = 5;

const rows = [];
for (const [key, { madeBy }] of Object.entries(map)) {
  const words = madeBy === "ai" || madeBy === "person" || key === "numberNotes";
  for (const locale of words ? ["en", "ko"] : ["all"]) {
    let { value, updatedAt } = readSample(key, words ? locale : "en");
    if (!full && key === "marketHistory") value = { days: value.days.slice(-HISTORY), closes: value.closes.slice(-HISTORY) };
    for (const [item, v] of key.startsWith("stock") ? Object.entries(value) : [["", value]]) {
      rows.push({ key, item, locale, value: !full && key === "stockHistory" ? v.slice(-HISTORY) : v, updated_at: updatedAt });
    }
  }
}

// Real data is judged by the same rules in Python: a pipeline test must get these same answers.
const { bigPicture, diagnose } = await import(new URL("lib/analysis.ts", src).href);
const PARITY_DAYS = 330;
const parity = Object.entries(readSample("stockHistory", "en").value)
  .slice(0, 3)
  .map(([ticker, all]) => {
    const candles = all.slice(-PARITY_DAYS);
    const days = [];
    for (let i = 215; i < PARITY_DAYS; i += 6) {
      const ctx = { hasNews: i % 4 === 1, marketMovePct: [0.3, -1.4, 1.2][(i / 6) % 3 | 0], shortInterestPct: (i % 5) * 4 };
      days.push({ i, ctx, weather: bigPicture(candles, i), ...diagnose(candles, i, ctx) });
    }
    return { ticker, bars: candles.map((c) => [c.time, c.open, c.high, c.low, c.close, c.volume]), days };
  });

const text = JSON.stringify(rows, null, full ? 0 : 1) + "\n";
const parityText = JSON.stringify(parity) + "\n";
const fixture = new URL("../../../pipeline/tests/fixtures/sample_content.json", import.meta.url);
const parityFixture = new URL("signal_parity.json", fixture);
if (mode === "--check") {
  if (readFileSync(fixture, "utf8") !== text || readFileSync(parityFixture, "utf8") !== parityText) {
    console.error("The sample content changed. Run `npm run sample:export` in apps/web and commit the result.");
    process.exit(1);
  }
} else {
  writeFileSync(full ? out : fixture, text);
  if (!full) writeFileSync(parityFixture, parityText);
  console.log(`Wrote ${rows.length} rows.`);
}
