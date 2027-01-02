import assert from "node:assert/strict";
import { test } from "node:test";
import { comparePeers, PEER_GROUPS } from "./peers.ts";

const company = (growth: number, margin: number, debt: number, owedIsEverything = false) => {
  const n = (value: number) => ({ value, status: "ok" as const });
  return { growth: n(growth), margin: n(margin), debt: n(debt), owedIsEverything };
};
const reports = {
  NVDA: company(90, 60, 0.1),
  AVGO: company(25, 40, 0.9),
  AMD: company(30, 10, 0.1),
  MU: company(50, 42, 0.2),
  INTC: company(0, 2, 0.4),
  V: company(11, 60, 0.6),
  MA: company(12, 57, 2.4),
  ORCL: company(12, 30, 4),
  PLTR: company(50, 30, 0.3, true),
  TSLA: company(-5, 5, 0.1),
};

test("the biggest difference comes first", () => {
  const nvda = comparePeers("NVDA", reports)!;
  assert.equal(nvda.group, "chips");
  assert.equal(nvda.factors[0].factor, "growth");
  assert.equal(nvda.factors[0].place, "top");
  assert.equal(nvda.factors[0].middle, 27.5); // the company itself is not in its own yardstick
  assert.deepEqual(nvda.factors[0].rows.map((r) => r.ticker), ["NVDA", "MU", "AMD", "AVGO", "INTC"]);
  assert.equal(comparePeers("MA", reports)!.factors[0].factor, "debt");
});

test("a small gap is called about the same, not a win", () => {
  const v = comparePeers("V", { ...reports, V: company(11.5, 60, 0.6) })!;
  assert.equal(v.factors.find((f) => f.factor === "growth")!.place, "same");
});

test("all liabilities are never compared with loans", () => {
  const pltr = comparePeers("PLTR", reports)!;
  assert.ok(pltr.factors.every((f) => f.factor !== "debt"));
  const orcl = comparePeers("ORCL", reports)!;
  assert.ok(orcl.factors.every((f) => f.factor !== "debt")); // only PLTR is left to compare with
});

test("a company with no rival here is compared with everyone", () => {
  const tsla = comparePeers("TSLA", reports)!;
  assert.equal(tsla.group, "all");
  assert.deepEqual(tsla.factors[0].rows, []);
  assert.equal(tsla.factors.find((f) => f.factor === "growth")!.of, 10);
  assert.equal(tsla.factors.find((f) => f.factor === "growth")!.place, "bottom");
});

test("no numbers or nobody to compare with means no comparison", () => {
  assert.equal(comparePeers("JPM", reports), null);
  assert.equal(comparePeers("TSLA", { TSLA: reports.TSLA, V: reports.V }), null);
});

test("no group lists a company twice", () => {
  for (const tickers of Object.values(PEER_GROUPS)) assert.equal(new Set(tickers).size, tickers.length);
});
