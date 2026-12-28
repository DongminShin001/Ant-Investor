import type { MetadataRoute } from "next";
import { readPiece } from "@/content";
import { IS_SAMPLE, SHOW_PRICES } from "@/content/mode";
import { DEFAULT_LOCALE, LOCALES } from "@/i18n/config";
import { languageUrls, siteUrl } from "@/lib/site";

const PAGES = ["", "/accuracy", "/numbers", "/learn", "/play/why", ...(SHOW_PRICES ? ["/big-picture", "/weather"] : [])];

/** Pages for search engines. Empty in sample mode: made-up data must never be found through search. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (IS_SAMPLE) return [];
  const [tickers, texts] = await Promise.all([
    readPiece("tickers", DEFAULT_LOCALE),
    readPiece(SHOW_PRICES ? "stockWhy" : "stockNews", DEFAULT_LOCALE),
  ]);
  const entry = (path: string, lastModified?: string) =>
    LOCALES.map((l) => ({ url: `${siteUrl()}/${l}${path}`, lastModified, alternates: { languages: languageUrls(path) } }));
  return [
    ...PAGES.flatMap((p) => entry(p)),
    // Only stocks with an explanation: an empty page helps nobody.
    ...(tickers?.value ?? []).flatMap(({ ticker }) => {
      const latest = texts?.value[ticker]?.[0];
      return latest ? entry(`/stock/${ticker}`, latest.time) : [];
    }),
  ];
}
