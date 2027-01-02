import type { MetadataRoute } from "next";
import { readPiece } from "@/content";
import { hasContent } from "@/content/news";
import { IS_SAMPLE, SHOW_PRICES } from "@/content/mode";
import { DEFAULT_LOCALE, LOCALES } from "@/i18n/config";
import { CALENDAR_KEYS } from "@/lib/numbers";
import { languageUrls, siteUrl } from "@/lib/site";

const PAGES = ["", "/stock-market-today", "/numbers", "/then-vs-now", ...CALENDAR_KEYS.map((k) => `/calendar/${k}`), "/learn", "/play", "/play/why", "/play/ant", "/play/type", "/accuracy", ...(SHOW_PRICES ? ["/big-picture", "/big-moves", "/weather"] : [])];

/** Pages for search engines. Empty in sample mode: made-up data must never be found through search. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (IS_SAMPLE) return [];
  const [tickers, texts, headlines, filings, health] = await Promise.all([
    readPiece("tickers", DEFAULT_LOCALE),
    readPiece(SHOW_PRICES ? "stockWhy" : "stockNews", DEFAULT_LOCALE),
    readPiece("stockHeadlines", DEFAULT_LOCALE),
    readPiece("stockFilings", DEFAULT_LOCALE),
    readPiece("stockHealth", DEFAULT_LOCALE),
  ]);
  const entry = (path: string, lastModified?: string) =>
    LOCALES.map((l) => ({ url: `${siteUrl()}/${l}${path}`, lastModified, alternates: { languages: languageUrls(path) } }));
  return [
    ...PAGES.flatMap((p) => entry(p)),
    ...(tickers?.value ?? []).flatMap(({ ticker: t }) => {
      const page = { texts: texts?.value[t], headlines: headlines?.value[t], filings: filings?.value[t], health: health?.value[t] };
      const day = [page.texts?.[0]?.time, page.headlines?.day].filter((d) => d !== undefined).sort().at(-1);
      return hasContent(page) ? entry(`/stock/${t}`, day) : [];
    }),
  ];
}
