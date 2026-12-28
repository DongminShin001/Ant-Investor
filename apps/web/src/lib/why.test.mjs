// Run with `npm test` (plain Node, no test library).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { whyNumber, whyQuestion, whySquares, whyStatus } from "./why.ts";

const bank = JSON.parse(readFileSync(new URL("../content/why-quiz.json", import.meta.url), "utf8"));

test("every question is complete in both languages and has a source", () => {
  assert.equal(new Set(bank.map((q) => q.id)).size, bank.length);
  for (const q of bank) {
    assert.match(q.date, /^\d{4}-\d{2}-\d{2}$/, q.id);
    const weekday = new Date(`${q.date}T00:00:00Z`).getUTCDay();
    assert.ok(weekday >= 1 && weekday <= 5, `${q.id} is not on a trading day`);
    assert.equal(new URL(q.source).protocol, "https:", q.id);
    assert.ok(q.pct !== 0, q.id);
    assert.equal(q.wrong.length, 3, q.id);
    assert.equal(q.clues.length, 2, q.id);
    for (const text of [q.what, q.answer, q.why, q.lesson, ...q.wrong, ...q.clues]) {
      assert.ok(text.en.trim() && text.ko.trim(), q.id);
      assert.match(text.ko, /[가-힣]/, `${q.id}: Korean text is missing`);
    }
  }
});

test("the right answer is in the same place in both languages, and moves around", () => {
  const places = bank.map((q, i) => {
    const en = whyQuestion(bank, i + 1, "en");
    const ko = whyQuestion(bank, i + 1, "ko");
    assert.equal(en.options[en.answer], q.answer.en);
    assert.equal(ko.options[ko.answer], q.answer.ko);
    assert.equal(new Set(en.options).size, 4);
    return en.answer;
  });
  assert.equal(new Set(places).size, 4);
});

test("the question changes at midnight in New York", () => {
  assert.equal(whyNumber(new Date("2026-12-28T05:00:00Z")), 1);
  assert.equal(whyNumber(new Date("2026-12-29T04:59:00Z")), 1);
  assert.equal(whyNumber(new Date("2026-12-29T05:00:00Z")), 2);
  // Clocks change on 14 March 2027; the count must not skip or repeat a day.
  assert.equal(whyNumber(new Date("2027-03-15T04:00:00Z")) - whyNumber(new Date("2027-03-14T05:00:00Z")), 1);
});

test("three tries, and the shared squares do not give the answer away", () => {
  assert.equal(whyStatus([], 2), "playing");
  assert.equal(whyStatus([0, 1], 2), "playing");
  assert.equal(whyStatus([0, 2], 2), "solved");
  assert.equal(whyStatus([0, 1, 3], 2), "missed");
  assert.equal(whySquares([0, 2], 2), "⬜🟩");
  assert.equal(whySquares([0, 1, 3], 2), "⬜⬜⬜");
});
