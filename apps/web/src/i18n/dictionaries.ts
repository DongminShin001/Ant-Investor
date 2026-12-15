// Server-side dictionary lookup. Client components receive the strings they need as props.
import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "./config";
import { en, type Dictionary } from "./dictionaries/en";
import { hi } from "./dictionaries/hi";
import { ko } from "./dictionaries/ko";
import { zh } from "./dictionaries/zh";

const DICTIONARIES: Record<Locale, Dictionary> = { en, ko, zh, hi };

export type { Dictionary };

/** The current route's locale (from the /[lang] segment) and its dictionary. */
export async function getI18n(): Promise<{ locale: Locale; dict: Dictionary }> {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  return { locale, dict: DICTIONARIES[locale] };
}
