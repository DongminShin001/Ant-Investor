// Run with `npm test` (plain Node, no test library).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { countUp, FUND_KEYS, FUND_STARTS, gridSteps, lastDate, lineAfter, PAST_TOPICS, startDate, valueAt } from "./past-markets.ts";

const past = JSON.parse(readFileSync(new URL("../content/past-markets.json", import.meta.url), "utf8"));
const months = { start: "2020-01", step: 1, values: [100, 110, 99, 132] };
const quarters = { start: "2020-03", step: 3, values: [100, 90, 120] };

test("a line starts at the last number from before the event", () => {
  assert.deepEqual(lineAfter(months, "2020-03-05", 1).map((p) => [p.month, Math.round(p.pct)]), [[0, 0], [1, -10]]);
  assert.equal(lineAfter(months, "2020-02-29", 1)[1].pct, lineAfter(months, "2020-03-05", 1)[1].pct); // a month's last day counts
  assert.deepEqual(lineAfter(quarters, "2020-08-02", 24).map((p) => p.month), [0, 3]); // stops at the newest number
  assert.deepEqual(lineAfter(months, "2019-12-31", 12), []);
  assert.equal(startDate(quarters, "2020-08-02"), "2020-06-30");
  assert.equal(lastDate(quarters), "2020-09-30");
});

test("only lines that got that far are counted", () => {
  const lines = [lineAfter(months, "2020-01-31", 12), lineAfter(months, "2020-02-29", 12), lineAfter(months, "2020-04-30", 12)];
  assert.equal(valueAt(lines[0], 0), 0);
  assert.deepEqual(countUp(lines, 2), { up: 1, of: 2 });
  assert.deepEqual(countUp(lines, 12), { up: 0, of: 0 });
});

test("grid lines hold every value and 0", () => {
  assert.deepEqual(gridSteps([3, 12, 41]), [0, 10, 20, 30, 40, 50]);
  assert.deepEqual(gridSteps([-31, 18]), [-40, -30, -20, -10, 0, 10, 20]);
  assert.ok(gridSteps([]).length >= 2);
});

test("the real numbers reach every event", () => {
  for (const { events } of Object.values(PAST_TOPICS)) for (const e of events) assert.ok(lineAfter(past.market, e.date, 24).length >= 2, e.key);
  for (const e of PAST_TOPICS.wars.events) assert.ok(lineAfter(past.oil, e.date, 24).length >= 2, e.key);
  if (!past.funds) return;
  assert.deepEqual(Object.keys(past.funds), [...FUND_KEYS]);
  const dates = Object.values(PAST_TOPICS).flatMap((t) => t.events);
  for (const s of FUND_STARTS) for (const k of FUND_KEYS) assert.ok(lineAfter(past.funds[k], dates.find((e) => e.key === s).date, 24).length >= 2, `${k} ${s}`);
});
