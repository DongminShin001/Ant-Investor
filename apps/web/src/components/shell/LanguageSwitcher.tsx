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
    <div role="radiogroup" aria-label={label} className="flex rounded-lg border border-border p-0.5 text-xs">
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
          className={`min-w-8 rounded-md px-2 py-1 font-semibold ${l === locale ? "bg-panel-2 text-foreground" : "text-faint hover:text-foreground"}`}
        >
          {SHORT[l]}
        </button>
      ))}
    </div>
  );
}
