"use client";

import { usePathname, useRouter } from "next/navigation";
import { LANG_COOKIE, LOCALE_META, LOCALES, type Locale } from "@/i18n/config";

/** Swap the /[lang] prefix of the current URL and remember the choice. */
export function switchLocalePath(pathname: string, to: Locale) {
  const parts = pathname.split("/");
  parts[1] = to;
  return parts.join("/") || `/${to}`;
}

export function rememberLocale(to: Locale) {
  document.cookie = `${LANG_COOKIE}=${to}; path=/; max-age=31536000; samesite=lax`;
}

export function LanguageSwitcher({ locale, label }: { locale: Locale; label: string }) {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <label className="relative flex items-center">
      <span className="sr-only">{label}</span>
      <span aria-hidden className="pointer-events-none absolute left-2 text-sm">🌐</span>
      <select
        value={locale}
        onChange={(e) => {
          const to = e.target.value as Locale;
          rememberLocale(to);
          router.push(switchLocalePath(pathname, to));
        }}
        className="appearance-none rounded-md border border-border bg-panel py-1 pl-7 pr-2 text-xs text-foreground"
      >
        {LOCALES.map((l) => (
          <option key={l} value={l}>
            {LOCALE_META[l].label}
          </option>
        ))}
      </select>
    </label>
  );
}
