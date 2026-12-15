// Server-side dictionary lookup. Client components receive the strings they need as props.
import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "./config";
import { en, type Dictionary } from "./dictionaries/en";
import { ko } from "./dictionaries/ko";

const DICTIONARIES: Record<Locale, Dictionary> = { en, ko };

export type { Dictionary };

/** The current route's locale (from the /[lang] segment) and its dictionary. */
export async function getI18n(): Promise<{ locale: Locale; dict: Dictionary }> {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  return { locale, dict: DICTIONARIES[locale] };
}
