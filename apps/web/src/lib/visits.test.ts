import assert from "node:assert/strict";
import { test } from "node:test";
import { isBot, mondayOf, newYorkDay, nextVisit } from "./visits.ts";

test("first visit, same day, second day, later", () => {
  const first = nextVisit(undefined, "2026-12-30")!;
  assert.deepEqual(first, { firstWeek: "2026-12-28", step: "new", newWeek: true, cookie: "2026-12-28.2026-12-30.0" });
  assert.equal(nextVisit(first.cookie, "2026-12-30"), null);
  const second = nextVisit(first.cookie, "2026-12-31")!;
  assert.deepEqual([second.step, second.newWeek], ["second", false]);
  const later = nextVisit(second.cookie, "2027-01-04")!;
  assert.deepEqual([later.step, later.newWeek, later.firstWeek], ["later", true, "2026-12-28"]);
});

test("a broken or future cookie starts over", () => {
  for (const c of ["", "x", "2026-12-29.2026-12-30.0", "2026-12-28.2027-05-01.1", "2026-99-99.2026-12-30.0"])
    assert.equal(nextVisit(c, "2026-12-30")?.step, "new", c);
});

test("days are New York days and weeks start on Monday", () => {
  assert.equal(newYorkDay(new Date("2026-12-31T03:00:00Z")), "2026-12-30");
  assert.equal(mondayOf("2027-01-03"), "2026-12-28"); // a Sunday
  assert.equal(mondayOf("2026-12-28"), "2026-12-28");
});

test("bots are not visitors", () => {
  assert.ok(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)"));
  assert.ok(isBot(""));
  assert.ok(!isBot("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile/15E148 Safari/604.1"));
});
