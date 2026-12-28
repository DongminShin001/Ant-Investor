// Makes a 30-second vertical video (1080x1920) from a "Today's why?" question.
//   node make-short.mjs --n 5 --lang ko --out out
//   node make-short.mjs --n 5 --lang ko --check     (only check that the words fit)
// No AI and no uploading: it reads why-quiz.json, draws each frame and saves an MP4 plus a
// text file with a title and description to paste. The answer is only on the website.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { fmt } from "../apps/web/src/i18n/config.ts";
import { whyNumber, whyQuestion } from "../apps/web/src/lib/why.ts";
import { ANT, escape, here, openPage, show, TEXT } from "./browser.mjs";

const { values: args } = parseArgs({
  options: {
    n: { type: "string" },
    lang: { type: "string", default: "en" },
    out: { type: "string", default: "out" },
    check: { type: "boolean", default: false },
    site: { type: "string", default: "ant-investor.vercel.app" },
  },
});

const lang = args.lang;
const t = TEXT[lang]?.short;
if (!t) throw new Error(`--lang must be en or ko, not "${lang}"`);
const n = args.n ? Number(args.n) : whyNumber(new Date());
if (!Number.isInteger(n) || n < 1) throw new Error(`--n must be a question number, not "${args.n}"`);

const bank = JSON.parse(readFileSync(here("../apps/web/src/content/why-quiz.json"), "utf8"));
const q = whyQuestion(bank, n, lang);
const intl = lang === "ko" ? "ko-KR" : "en-US";
const pct = new Intl.NumberFormat(intl, { style: "percent", signDisplay: "always", maximumFractionDigits: 1 }).format(q.pct / 100);
const date = new Date(`${q.date}T00:00:00Z`).toLocaleDateString(intl, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
// Two wrong reasons are crossed out near the end, leaving a real choice.
const out = q.options.map((_, i) => i).filter((i) => i !== q.answer).slice(0, 2);

const FPS = 30;
const LENGTH = 30;
const COUNT = [10, 11, 12, 13, 14];
/** When each piece appears (and leaves), in seconds. */
const PARTS = [
  { id: "hook", from: 0, to: 3.2 },
  { id: "top", from: 3.2, to: 26 },
  ...q.options.map((_, i) => ({ id: `o${i}`, from: 4 + i * 1.4, to: 26 })),
  ...COUNT.map((s, i) => ({ id: `c${i}`, from: s, to: s + 1 })),
  { id: "clue0", from: 15, to: 18.5 },
  { id: "clue1", from: 18.5, to: 22 },
  { id: "last", from: 22, to: 26 },
  { id: "end", from: 26, to: LENGTH },
];
const FADE = 0.3;
const CROSS_AT = 22;

const color = q.pct > 0 ? "#2fb38f" : "#f2554e";
// YouTube covers the bottom and the right edge with its own buttons, so nothing important goes there.
const css = `
  .p{position:absolute;left:72px;right:72px}
  .ant{color:#f2b705;width:120px}
  .pct{color:${color};font-weight:700;letter-spacing:-.04em;line-height:1}
  #hook{top:380px}#hook h1{font-size:84px;line-height:1.2;font-weight:900}#hook .pct{font-size:300px;margin:40px 0 20px -10px}
  #hook .day{font-size:64px;color:#b9c1cb}#hook .why{font-size:170px;font-weight:900;color:#f2b705;margin-top:60px}
  #top{top:170px}#top .date{font-size:38px;color:#b9c1cb}#top h2{font-size:58px;line-height:1.25;font-weight:900;margin-top:12px}#top .pct{font-size:130px;margin-top:20px}
  .o{height:160px;display:flex;align-items:center;gap:32px;padding:0 36px;border-radius:36px;background:#1f242d;font-size:43px;line-height:1.28;font-weight:700;right:110px}
  .o b{color:#f2b705;font-size:52px}.o.x{color:#5b6573;text-decoration:line-through}.o.x b{color:#5b6573}
  .low{top:1330px;right:150px}.count{display:flex;align-items:center;gap:40px;font-size:58px;font-weight:900}
  .count span{width:150px;height:150px;border-radius:50%;background:#f2b705;color:#12161c;font-size:90px;display:grid;place-items:center;font-weight:700}
  .clue{font-size:46px;line-height:1.4;background:#3a2f10;color:#f5cf5a;border-radius:36px;padding:32px 40px}.clue b{display:block;font-size:36px}
  #last{font-size:62px;font-weight:900;color:#f2b705}
  #end{top:480px}#end h1{font-size:130px;line-height:1.15;font-weight:900;margin:50px 0 30px}#end .free{font-size:56px;color:#b9c1cb}
  #end .url{margin-top:70px;display:inline-block;background:#f2b705;color:#12161c;border-radius:36px;padding:30px 44px;font-size:56px;font-weight:700}
  #end .note{margin-top:80px;font-size:34px;color:#8f99a6;line-height:1.5}`;
const e = escape;
const body = `
  <div class="p" id="hook"><h1>${e(q.what)}</h1><div class="pct num">${e(pct)}</div><div class="day">${t.day}</div><div class="why">${t.why}</div></div>
  <div class="p" id="top"><div class="date">${t.real} · ${e(date)}</div><h2>${e(q.what)}</h2><div class="pct num">${e(pct)}</div></div>
  ${q.options.map((o, i) => `<div class="p o" id="o${i}" style="top:${560 + i * 184}px"><b class="num">${"ABCD"[i]}</b><span>${e(o)}</span></div>`).join("")}
  ${COUNT.map((_, i) => `<div class="p low count" id="c${i}"><span class="num">${COUNT.length - i}</span>${t.pick}</div>`).join("")}
  ${q.clues.map((c, i) => `<div class="p low clue" id="clue${i}"><b>${t.clue} ${i + 1}</b>${e(c)}</div>`).join("")}
  <div class="p low" id="last">${t.last}</div>
  <div class="p" id="end"><div class="ant">${ANT}</div><h1>${t.end}</h1><div class="free">${t.free}</div><div class="url num">${e(args.site)}</div><div class="note">${t.note}</div></div>`;

/** How visible each piece is at one moment, 0 to 1. Frames that look the same are drawn once. */
function look(time) {
  return PARTS.map(({ id, from, to }) => {
    if (time < from || time >= to) return [id, 0];
    // The very first frame is the preview picture, so it is never blank.
    return [id, from === 0 ? 1 : Math.min(1, Number(((time - from) / FADE).toFixed(3)))];
  });
}

const dir = mkdtempSync(join(tmpdir(), "short-"));
const outDir = resolve(args.out);
if (!args.check) mkdirSync(outDir, { recursive: true });
const name = join(outDir, `why-${n}-${lang}`);
const { browser, page } = await openPage(1080, 1920);
try {
  await show(page, lang, css, body);
  // The answers have a fixed height; everything else must end above the next piece.
  const tooBig = await page.evaluate(() =>
    [...document.querySelectorAll(".p")]
      .filter((el) => {
        if (el.scrollWidth > el.clientWidth + 1) return true;
        if (el.classList.contains("o")) return el.scrollHeight > el.clientHeight;
        return el.getBoundingClientRect().bottom > (el.id === "top" ? 550 : 1660);
      })
      .map((el) => el.id),
  );
  if (tooBig.length) throw new Error(`Question ${n} (${lang}): text does not fit in ${tooBig.join(", ")}`);
  if (args.check) {
    console.log(`Question ${n} (${lang}) fits`);
    process.exit(0);
  }

  const frames = [];
  let lastKey = "";
  for (let f = 0; f < LENGTH * FPS; f++) {
    const time = f / FPS;
    const state = look(time);
    const crossed = time >= CROSS_AT ? out : [];
    const key = JSON.stringify([state, crossed]);
    if (key === lastKey) {
      frames.at(-1).count++;
      continue;
    }
    lastKey = key;
    await page.evaluate(
      ([state, crossed]) => {
        for (const [id, v] of state) {
          const el = document.getElementById(id);
          el.style.opacity = v;
          el.style.transform = `translateY(${(1 - v) ** 2 * 40}px)`;
        }
        for (const el of document.querySelectorAll(".o")) el.classList.toggle("x", crossed.includes(Number(el.id.slice(1))));
      },
      [state, crossed],
    );
    const file = `${frames.length}.jpg`;
    await page.screenshot({ path: join(dir, file), type: "jpeg", quality: 95 });
    frames.push({ file, count: 1 });
  }
  const list = frames.map(({ file, count }) => `file '${file}'\nduration ${count / FPS}`).join("\n");
  writeFileSync(join(dir, "frames.txt"), `${list}\nfile '${frames.at(-1).file}'\n`);
} finally {
  await browser.close();
}

// Our own soft beeps, so there is no music license to worry about: [second, pitch, loudness].
const beeps = [
  [0, 440, 0.3], [0.12, 660, 0.3],
  ...q.options.map((_, i) => [4 + i * 1.4, 520, 0.15]),
  ...COUNT.map((s) => [s, 880, 0.2]),
  [15, 587, 0.25], [18.5, 587, 0.25], [22, 330, 0.3], [26, 523, 0.3], [26.12, 659, 0.3], [26.24, 784, 0.3],
];
const sound = beeps.map(([at, hz, loud]) => `gte(t,${at})*${loud}*sin(2*PI*${hz}*(t-${at}))*exp(-9*(t-${at}))`).join("+");

const ffmpeg = spawnSync(
  "ffmpeg",
  ["-y", "-loglevel", "error", "-f", "concat", "-i", join(dir, "frames.txt"), "-f", "lavfi", "-i", `aevalsrc='${sound}':s=44100:d=${LENGTH}`,
    "-t", String(LENGTH), "-vf", `fps=${FPS},tpad=stop_mode=clone:stop_duration=${LENGTH}`, "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", `${name}.mp4`],
  { stdio: "inherit" },
);
rmSync(dir, { recursive: true });
if (ffmpeg.error) throw ffmpeg.error;
if (ffmpeg.status !== 0) process.exit(ffmpeg.status ?? 1);

const url = `https://${args.site}/${lang}/play/why/${n}`;
writeFileSync(`${name}.txt`, `${fmt(t.title, { what: q.what, pct })}\n\n${fmt(t.body, { url })}\n`);
console.log(`${name}.mp4`);
