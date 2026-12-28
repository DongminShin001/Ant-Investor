import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cleanEntry, cleanTicker, currentPlan, dueForReview, editTime, mergeDiary, recapType, trackRecord, visible, wipe,
  type DiaryEntry,
} from "./diary-model.ts";

const T = "2026-12-01T00:00:00.000Z";
const note = (id: string, more: Partial<DiaryEntry> = {}): DiaryEntry => ({
  id, day: "2026-12-01", kind: "buy", ticker: "NVDA", reason: "why", mood: null, plan: "", price: null, market: null,
  kept: null, lesson: "", deleted: false, createdAt: T, updatedAt: T, ...more,
});

test("bad stored notes are dropped, long ones are cut", () => {
  assert.equal(cleanEntry({ id: "x" }), null);
  assert.equal(cleanEntry({ ...note("a"), kind: "yolo" }), null);
  assert.equal(cleanEntry({ ...note("a"), reason: "x".repeat(9000) })?.reason.length, 5000);
  assert.equal(cleanEntry({ ...note("a"), price: "12.5" })?.price, 12.5);
  assert.equal(cleanEntry({ ...note("a"), price: null })?.price, null);
  assert.equal(cleanEntry({ ...note("a"), updatedAt: "2026-12-01T00:00:00+00:00" })?.updatedAt, T);
  // Values the database would refuse must not reach it: one bad note would stop every sync.
  assert.equal(cleanEntry({ ...note("a"), price: 1e12 })?.price, null);
  assert.equal(cleanEntry({ ...note("a"), price: 0.00001 })?.price, null);
  assert.equal(cleanEntry({ ...note("a"), day: "2026-13-40" }), null);
  assert.equal(cleanEntry({ ...note("a"), day: "2026-02-30" }), null);
  assert.equal(cleanTicker(" brk.b "), "BRK.B");
  assert.equal(cleanTicker("not a ticker!"), null);
});

test("merge: newest wins, both ways, and deletes travel", () => {
  const later = "2026-12-02T00:00:00.000Z";
  const mine = [note("a", { reason: "new", updatedAt: later }), note("b"), note("mine")];
  const theirs = [note("a"), wipe(note("b"), later), note("theirs")];
  const { merged, push } = mergeDiary(mine, theirs);
  assert.deepEqual(push.map((e) => e.id), ["a", "mine"]);
  assert.deepEqual(visible(merged).map((e) => e.id).sort(), ["a", "mine", "theirs"]);
  assert.equal(merged.find((e) => e.id === "a")?.reason, "new");
  assert.equal(merged.find((e) => e.id === "b")?.reason, "");
  assert.equal(mergeDiary(merged, merged).push.length, 0);
});

test("an edit is always newer than what it replaces", () => {
  assert.ok(editTime("2030-01-01T00:00:00.000Z", Date.parse(T)) > "2030-01-01T00:00:00.000Z");
});

test("plans", () => {
  const all = [note("old", { plan: "A", day: "2026-10-01" }), note("new", { plan: "B" }), note("other", { ticker: "TSLA" })];
  assert.equal(currentPlan(all, "NVDA")?.plan, "B");
  assert.equal(currentPlan(all, "TSLA"), undefined);
  assert.deepEqual(dueForReview(all, "2026-12-28").map((e) => e.id), ["old"]);
});

test("track record and recap", () => {
  const all = [
    note("1", { kind: "sell", mood: "scared" }),
    note("2", { kind: "sell", mood: "scared", kept: "partly", ticker: "TSLA" }),
    note("3", { kept: "yes" }),
    note("4", { day: "2025-05-05" }),
    wipe(note("5"), T),
  ];
  const r = trackRecord(all, 2026);
  assert.equal(r.notes, 3);
  assert.equal(r.stocks, 2);
  assert.equal(r.scaredSells, 2);
  assert.equal(r.keptPct, 75);
  assert.equal(r.topTicker, "NVDA");
  assert.equal(recapType(r), "scared");
  assert.equal(trackRecord([]).keptPct, null);
  assert.equal(trackRecord(all).notes, 4);
});
