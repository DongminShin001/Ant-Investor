"use client";

import { usePathname, useRouter } from "next/navigation";
import { LANG_COOKIE, LOCALES, type Locale } from "@/i18n/config";

/** Swap the /[lang] prefix of the current URL. */
export function switchLocalePath(pathname: string, to: Locale) {
  const parts = pathname.split("/");
  parts[1] = to;
  return parts.join("/") || `/${to}`;
}

export function rememberLocale(to: Locale) {
  document.cookie = `${LANG_COOKIE}=${to}; path=/; max-age=31536000; samesite=lax`;
}

const SHORT: Record<Locale, string> = { en: "EN", ko: "한" };

/** Two-option language toggle. */
export function LanguageSwitcher({ locale, label }: { locale: Locale; label: string }) {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full border border-border p-1 text-xs">
      {LOCALES.map((l) => (
        <button
          key={l}
          role="radio"
          aria-checked={l === locale}
          onClick={() => {
            if (l === locale) return;
            rememberLocale(l);
            router.push(switchLocalePath(pathname, l));
          }}
          className={`min-h-8 min-w-9 rounded-full px-2.5 font-bold ${l === locale ? "bg-ink text-on-ink" : "text-faint hover:text-foreground"}`}
        >
          {SHORT[l]}
        </button>
      ))}
    </div>
  );
}
