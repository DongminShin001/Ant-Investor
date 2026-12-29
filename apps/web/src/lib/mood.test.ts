import assert from "node:assert/strict";
import { test } from "node:test";
import { moodStep } from "./mood.ts";

test("a score falls in one of five steps", () => {
  assert.deepEqual([0, 19, 20, 50, 79, 80, 100].map(moodStep), [0, 0, 1, 2, 3, 4, 4]);
});
