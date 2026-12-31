// After `npm run build`: opens every page that was built ahead of time, the way a search engine
// first sees it (no scripts), and fails if something search engines need is missing.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../.next/server/app/", import.meta.url).pathname;
const sample = (process.env.DATA_MODE || "sample") === "sample";
/** The daily question is drawn when someone visits, and /my is a personal page with a loading picture. */
const DRAWN_LATER = /^\/(en|ko)\/(play\/why(\/|$)|my$)/;

const problems = [];
let checked = 0;
for (const file of readdirSync(root, { recursive: true })) {
  const path = `/${file.replace(/\.html$/, "")}`;
  if (!/^\/(en|ko)(\/|$)/.test(path) || !file.endsWith(".html")) continue;
  if (path.includes("[")) continue; // shells for addresses not known yet
  // Next.js keeps the answer code next to the page; "not found" pages have nothing to find.
  const meta = join(root, file.replace(/\.html$/, ".meta"));
  if (existsSync(meta) && JSON.parse(readFileSync(meta, "utf8")).status === 404) continue;

  const html = readFileSync(join(root, file), "utf8");
  const bad = (what) => problems.push(`${path}: ${what}`);
  const count = (pattern) => (html.match(pattern) ?? []).length;
  checked++;
  if (sample ? !/<meta name="robots" content="noindex/.test(html) : false) bad("sample data without noindex");
  if (count(/<link rel="canonical"/g) !== 1) bad("needs exactly one canonical address");
  if (count(/<link rel="alternate" hrefLang="(en|ko|x-default)"/gi) !== 3) bad("needs both language addresses");
  if (count(/<meta name="description" content="[^"]{10,}"/g) !== 1) bad("needs one description");
  if (count(/<meta property="og:image"/g) !== 1) bad("needs a picture for shared links");
  if (DRAWN_LATER.test(path)) continue;
  // Text sent after </main> is hidden until a script moves it: slower on phones, invisible to simple crawlers.
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  if (!main.includes("<h1")) bad("the text is not in the first HTML (is it inside <Suspense> or behind a loading.tsx?)");
}
if (checked < 50) problems.push(`only ${checked} pages found: did the build run?`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`${checked} pages are ready for search engines.`);
