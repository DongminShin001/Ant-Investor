import type { MetadataRoute } from "next";
import { readPiece } from "@/content";
import { IS_SAMPLE } from "@/content/mode";
import { DEFAULT_LOCALE, LOCALES } from "@/i18n/config";
import { languageUrls, siteUrl } from "@/lib/site";

const PAGES = ["", "/accuracy", "/big-picture", "/numbers", "/learn", "/weather"];

/** Pages for search engines. Empty in sample mode: made-up data must never be found through search. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (IS_SAMPLE) return [];
  const [tickers, why] = await Promise.all([readPiece("tickers", DEFAULT_LOCALE), readPiece("stockWhy", DEFAULT_LOCALE)]);
  const entry = (path: string, lastModified?: string) =>
    LOCALES.map((l) => ({ url: `${siteUrl()}/${l}${path}`, lastModified, alternates: { languages: languageUrls(path) } }));
  return [
    ...PAGES.flatMap((p) => entry(p)),
    // Only stocks with an explanation: an empty page helps nobody.
    ...(tickers?.value ?? []).flatMap(({ ticker }) => {
      const latest = why?.value[ticker]?.[0];
      return latest ? entry(`/stock/${ticker}`, latest.time) : [];
    }),
  ];
}
