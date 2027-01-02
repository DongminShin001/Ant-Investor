// Run with `npm test` (plain Node, no test library).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { closestEvent, countUp, factsAt, FUND_KEYS, FUND_STARTS, gridSteps, lastDate, lineAfter, PAST_TOPICS, startDate, topicInNews, valueAt } from "./past-markets.ts";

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
  assert.deepEqual(Object.keys(past.funds), [...FUND_KEYS]);
  const dates = Object.values(PAST_TOPICS).flatMap((t) => t.events);
  for (const s of FUND_STARTS) for (const k of FUND_KEYS) assert.ok(lineAfter(past.funds[k], dates.find((e) => e.key === s).date, 24).length >= 2, `${k} ${s}`);
});

const flat = (values) => ({ start: "2020-01", step: 1, values });
const economy = {
  oil: { ...flat([...Array(12).fill(50), 75, 100]) },
  inflation: flat([2, 8, null, 7]),
  jobless: flat([4, 10, 5, 9]),
  rate: flat([1, 5, 3, 5]),
};

test("facts come from the last full month, and a month never published stays empty", () => {
  assert.deepEqual(factsAt(economy, "2020-03-10"), { inflation: 8, jobless: 10, rate: 5, oilYear: null });
  assert.equal(factsAt(economy, "2020-03-31").inflation, null);
  assert.deepEqual(factsAt(economy), { inflation: 7, jobless: 9, rate: 5, oilYear: 100 });
  assert.equal(factsAt({ ...economy, inflation: undefined }).inflation, null);
});

test("the closest past event has the most similar economy", () => {
  const events = [{ key: "a", date: "2020-01-31" }, { key: "b", date: "2020-02-29" }, { key: "c", date: "2020-04-30", now: true }];
  assert.equal(closestEvent(economy, events).then.key, "b");
  assert.equal(closestEvent(economy, events.slice(0, 2)), null);
  assert.equal(closestEvent(economy, [{ key: "x", date: "2020-03-31" }, events[2]]), null);
});

test("news titles lead to the right comparison, or to none", () => {
  const topic = (t) => topicInNews([t]);
  assert.equal(topic("Stocks slide as Iran war enters tenth month"), "wars");
  assert.equal(topic("Oil prices jump after OPEC meeting"), "oil");
  assert.equal(topic("Fed raises interest rates for the second time"), "hikes");
  assert.equal(topic("Fed cuts rates by a quarter point"), "cuts");
  assert.equal(topic("Economists see lower odds of a recession"), "recessions");
  for (const t of ["Trade war fears return", "Netflix and Disney in a streaming war", "Olive oil maker goes public", "Retail sales grew less than expected", "Bank of Japan raises rates"]) assert.equal(topic(t), null, t);
});

test("the day's biggest stories decide the comparison", () => {
  const [tariffs, war, cut] = ["New tariffs on Canadian steel start", "Stocks slide as Iran war enters tenth month", "Fed cuts rates by a quarter point"];
  assert.equal(topicInNews([tariffs, cut, war]), "cuts"); // the order of the news, not of our list
  assert.equal(topicInNews([tariffs, tariffs, tariffs, war]), null); // too far down
});
