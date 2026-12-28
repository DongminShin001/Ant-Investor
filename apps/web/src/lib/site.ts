import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/i18n/config";

/** The site's public address: SITE_URL, else the address Vercel gives the project. */
export function siteUrl(): string {
  if (process.env.SITE_URL) return process.env.SITE_URL;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}

/** The same page in every language, for search engines. No country: Korean readers are in the US too. `path` starts with "/" or is "" for home. */
export const languageUrls = (path: string): Record<string, string> => ({
  ...Object.fromEntries(LOCALES.map((l) => [l, `${siteUrl()}/${l}${path}`])),
  "x-default": `${siteUrl()}/${DEFAULT_LOCALE}${path}`,
});

export const pageAlternates = (path: string, locale: Locale) => ({
  canonical: `${siteUrl()}/${locale}${path}`,
  languages: languageUrls(path),
});
