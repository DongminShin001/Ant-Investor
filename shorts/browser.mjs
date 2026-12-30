// Shared by make-short.mjs and cards.mjs: a browser that draws our HTML with the site's own fonts.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// require() also finds a globally installed Playwright.
const { chromium } = createRequire(import.meta.url)("playwright");
const fonts = new URL("../apps/web/node_modules/@fontsource-variable/", import.meta.url);

export const ANT = `<svg viewBox="6 4 21 19"><g fill="currentColor"><circle cx="22.5" cy="11" r="2.6"/><ellipse cx="17.5" cy="14.6" rx="2.4" ry="2" transform="rotate(-35 17.5 14.6)"/><ellipse cx="11.6" cy="18.6" rx="3.8" ry="2.9" transform="rotate(-35 11.6 18.6)"/></g><g stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none"><path d="M23.6 8.6 L25.4 5.8"/><path d="M21.6 8.4 L21.2 5.4"/><path d="M16.2 16.2 L14.6 20.4"/><path d="M18.6 15.8 L19.6 20"/><path d="M17 13.2 L14.6 10.6"/></g></svg>`;

export const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Open a page of a fixed size. It starts from a file so it may load the font files. */
export async function openPage(width, height) {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(new URL("blank.html", import.meta.url).href);
  return { browser, page };
}

export async function show(page, lang, css, body) {
  await page.evaluate(
    ([lang, fonts, css, body]) => {
      document.documentElement.lang = lang;
      document.head.innerHTML = `
        <link rel="stylesheet" href="${fonts}noto-sans-kr/index.css">
        <link rel="stylesheet" href="${fonts}space-grotesk/index.css">
        <style>*{box-sizing:border-box;margin:0}
        body{background:#12161c;color:#e9ecf0;font-family:"Noto Sans KR Variable",sans-serif;text-wrap:balance}
        :lang(ko){word-break:keep-all}.num{font-family:"Space Grotesk Variable","Noto Sans KR Variable"}${css}</style>`;
      document.body.innerHTML = body;
      return Promise.all([...document.querySelectorAll("link")].map((l) => new Promise((ok, no) => { l.onload = ok; l.onerror = no; })));
    },
    [lang, fonts.href, css, body],
  );
  await page.evaluate(() => document.fonts.ready.then(() => {}));
}

export const here = (path) => fileURLToPath(new URL(path, import.meta.url));

/** Every word in the videos and pictures, both languages side by side. */
export const TEXT = JSON.parse(readFileSync(here("text.json"), "utf8"));

/** The app's name, kept in one place for the whole project. */
export const BRAND = JSON.parse(readFileSync(here("../apps/web/src/i18n/brand.json"), "utf8"));
