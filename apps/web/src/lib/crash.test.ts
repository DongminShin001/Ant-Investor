import assert from "node:assert/strict";
import { test } from "node:test";
import { browserOf, cleanMessage, isNoise, pageOf, parseCrash, placeOf } from "./crash.ts";

test("text a person wrote never gets into the message", () => {
  const cases: [string, string][] = [
    ["SyntaxError", `Unexpected token 'I', "I sold it's gone" is not valid JSON`],
    ["Error", "Cannot save 'I sold it's gone'"],
    ["Error", "bad “I sold gone” value"],
    ["Error", "me gone@example.com"],
    ["Error", "https://x.com/?q=gone failed"],
  ];
  for (const [name, message] of cases) assert.doesNotMatch(cleanMessage(name, message), /gone/, message);
  assert.equal(cleanMessage("Error", "id 12345678"), "Error: id #");
  assert.ok(cleanMessage("Error", "x".repeat(999)).length <= 200);
});

test("useful parts stay", () => {
  const m = "Cannot read properties of undefined (reading 'price')";
  assert.equal(cleanMessage("TypeError", m), `TypeError: ${m}`);
  assert.equal(placeOf("at a (https://x.com/_next/static/chunks/0a-b~1.js?dpl=d1:12:345)\n at b"), "/_next/static/chunks/0a-b~1.js:12:345");
  assert.equal(placeOf("at <anonymous>"), "");
});

test("pages lose language, search words and codes", () => {
  assert.equal(pageOf("/en/play/match/secret?ant=5"), "/play/match");
  assert.equal(pageOf("/ko/stock/NVDA"), "/stock/NVDA");
  assert.equal(pageOf("/en"), "/");
  assert.equal(pageOf("/en/a@b.com"), "/-");
});

test("noise is skipped", () => {
  assert.ok(isNoise("TypeError: Failed to fetch", ""));
  assert.ok(isNoise("x", "at chrome-extension://abc/a.js:1:1"));
  assert.ok(!isNoise("TypeError: x is not a function", "at https://x.com/_next/static/a.js:1:1"));
});

test("browser names", () => {
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)";
  assert.equal(browserOf(`${mac} Chrome/143.0.0.0 Safari/537.36`), "Chrome 143, Mac");
  assert.equal(browserOf(`${mac} Chrome/143.0.0.0 Safari/537.36 Edg/143.0`), "Edge 143, Mac");
  assert.equal(browserOf("Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605 Version/19.1 Mobile/15E Safari/604.1"), "Safari 19, iOS");
  assert.equal(browserOf("strange"), "Other, Other");
});

test("only well-formed reports are accepted", () => {
  const good = { message: "TypeError: x", place: "/_next/static/chunks/a.js:1:2", page: "/stock/NVDA" };
  assert.deepEqual(parseCrash(good), good);
  assert.deepEqual(parseCrash({ ...good, place: "" })?.place, "");
  for (const bad of [null, {}, { ...good, message: "" }, { ...good, message: "x".repeat(201) }, { ...good, page: "/en/a?b=c" }, { ...good, place: "hello" }])
    assert.equal(parseCrash(bad), null);
});
