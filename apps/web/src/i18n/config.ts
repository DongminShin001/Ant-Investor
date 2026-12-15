// Supported languages. Add a locale here and a dictionary in ./dictionaries.
// Chinese and Hindi were built once and removed until we can review them (see ROADMAP).
export const LOCALES = ["en", "ko"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const hasLocale = (value: string): value is Locale =>
  (LOCALES as readonly string[]).includes(value);

export const LOCALE_META: Record<Locale, { label: string; intl: string }> = {
  en: { label: "English", intl: "en-US" },
  ko: { label: "한국어", intl: "ko-KR" },
};

/** Cookie the proxy reads to remember the chosen language. */
export const LANG_COOKIE = "ant-lang";

/** Fill `{name}` placeholders in a dictionary string. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}
