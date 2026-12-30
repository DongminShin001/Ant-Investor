import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const names = Object.values(JSON.parse(read("brand.json")));

test("the app's name is written only in brand.json, so it can change in one place", () => {
  for (const dir of ["dictionaries/", "email/"])
    for (const file of readdirSync(new URL(dir, import.meta.url)))
      for (const name of names) assert.ok(!read(dir + file).includes(name), `${dir}${file} contains "${name}": use the name from brand.json`);
});
