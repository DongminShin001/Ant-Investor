// Draws the pictures shown when a quiz link is posted in a chat (apps/web/public/share).
// Run again after changing a title: node cards.mjs
import { ANT, escape, here, openPage, show, TEXT, BRAND } from "./browser.mjs";

const css = `body{display:flex;align-items:center;gap:70px;height:630px;padding:0 90px}.ant{color:#f2b705;width:230px;flex:none}
  h1{font-size:92px;line-height:1.15;font-weight:900}p{font-size:38px;color:#b9c1cb;margin-top:24px;line-height:1.4}b{display:block;margin-top:44px;font-size:34px;color:#f2b705}`;

const { browser, page } = await openPage(1200, 630);
for (const [lang, { cards }] of Object.entries(TEXT)) {
  for (const [name, { title, line }] of Object.entries(cards)) {
    await show(page, lang, css, `<div class="ant">${ANT}</div><div><h1>${escape(title)}</h1><p>${escape(line)}</p><b class="num">${escape(BRAND[lang])}</b></div>`);
    await page.screenshot({ path: here(`../apps/web/public/share/${name}-${lang}.png`) });
  }
}
await browser.close();
