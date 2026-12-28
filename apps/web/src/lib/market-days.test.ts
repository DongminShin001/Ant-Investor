import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, currentStreak, isMarketDay, lastMarketDays, longestStreak, together } from "./market-days.ts";

test("NYSE holidays", () => {
  // 2027 checked against https://www.nyse.com/trade/hours-calendars
  const closed = [
    "2026-01-01", "2026-01-19", "2026-02-16", "2026-04-03", "2026-05-25", "2026-06-19", "2026-07-03", "2026-09-07",
    "2026-11-26", "2026-12-25",
    "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31", "2027-06-18", "2027-07-05", "2027-09-06",
    "2027-11-25", "2027-12-24",
  ];
  const found: string[] = [];
  for (let d = "2026-01-01"; d <= "2027-12-31"; d = addDays(d, 1)) {
    const w = new Date(`${d}T00:00:00Z`).getUTCDay();
    if (w % 6 !== 0 && !isMarketDay(d)) found.push(d);
  }
  assert.deepEqual(found, closed);
});

test("weekends and holidays do not break a streak", () => {
  const days = new Set(["2026-12-23", "2026-12-24", "2026-12-28"]); // 25 = Christmas, 26-27 = weekend
  assert.equal(currentStreak(days, "2026-12-28"), 3);
  assert.equal(currentStreak(days, "2026-12-29"), 3, "today is still open");
  assert.equal(currentStreak(days, "2026-12-30"), 0, "the 29th was missed");
  assert.equal(longestStreak(days), 3);
});

test("empty, weekend-only and shared days", () => {
  assert.equal(currentStreak(new Set(), "2026-12-28"), 0);
  assert.equal(longestStreak(new Set(["2026-12-26"])), 0);
  const both = together(new Set(["2026-12-28", "2026-12-24"]), new Set(["2026-12-28"]));
  assert.equal(currentStreak(both, "2026-12-28"), 1);
  assert.deepEqual(lastMarketDays("2026-12-27", 2), ["2026-12-23", "2026-12-24"]);
});
