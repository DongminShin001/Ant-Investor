import type { Metadata } from "next";
import { IS_SAMPLE } from "@/content/mode";
import { getI18n } from "@/i18n/dictionaries";
import { pageAlternates } from "./site";

/** Sample data is made up, so it must never turn up in search results. */
const HIDDEN = { index: false, follow: false };

/**
 * What search engines and link previews get about a page. Every page uses this, so none can forget
 * its own address, its other language, or to stay hidden while the site shows sample data.
 * Pictures: `shorts/cards.mjs`.
 */
export async function pageMeta({
  path,
  title,
  description,
  picture = "site",
  index = true,
}: {
  /** Address without the language: "/numbers", or "" for home. */
  path: string;
  /** Left out: the site's own title. */
  title?: string;
  description: string;
  picture?: "site" | "why" | "match";
  /** False for personal pages and pages with too little on them. */
  index?: boolean;
}): Promise<Metadata> {
  const { locale, dict } = await getI18n();
  const images = [{ url: `/share/${picture}-${locale}.png`, width: 1200, height: 630 }];
  const card = { title: title ?? dict.meta.title, description, images };
  return {
    title,
    description,
    alternates: pageAlternates(path, locale),
    robots: IS_SAMPLE ? HIDDEN : { index, follow: true },
    openGraph: { ...card, siteName: dict.meta.title, type: "website" },
    twitter: { card: "summary_large_image", ...card },
  };
}
