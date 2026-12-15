"use client";

import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { LOCALE_META, LOCALES, type Locale } from "@/i18n/config";
import { THEME_KEY, UPDOWN_KEY } from "../shell/ThemeScript";
import { rememberLocale, switchLocalePath } from "../shell/LanguageSwitcher";

type Theme = "system" | "light" | "dark" | "warm";
type UpDown = "auto" | "red" | "green";

const SWATCH: Record<Theme, [string, string, string]> = {
  system: ["#f4f5f7", "#0b0e14", "#f5b041"],
  light: ["#f4f5f7", "#ffffff", "#f5b041"],
  dark: ["#0b0e14", "#1a2030", "#f5b041"],
  warm: ["#15110d", "#2a221b", "#f0a640"],
};

export interface SettingsLabels {
  theme: string;
  themes: Record<Theme, string>;
  colors: string;
  colorsHint: string;
  colorModes: Record<UpDown, string>;
  language: string;
  savedLocally: string;
}

function save(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage blocked (private mode): the choice still applies until reload.
  }
}

/** Set or clear a data-* attribute on <html>, where the CSS themes read it. */
function setHtmlAttr(name: string, value: string | null) {
  const el = document.documentElement;
  if (value === null) el.removeAttribute(name);
  else el.setAttribute(name, value);
}

function subscribeHtml(onChange: () => void) {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-updown"] });
  return () => obs.disconnect();
}

/** Read a data-* attribute of <html> as React state (server render uses the default). */
function useHtmlAttr<T extends string>(name: string, fallback: T): T {
  return useSyncExternalStore(
    subscribeHtml,
    () => (document.documentElement.getAttribute(name) as T | null) ?? fallback,
    () => fallback,
  );
}

export function SettingsForm({ locale, labels }: { locale: Locale; labels: SettingsLabels }) {
  const router = useRouter();
  const pathname = usePathname();
  const theme = useHtmlAttr<Theme>("data-theme", "system");
  const updown = useHtmlAttr<UpDown>("data-updown", "auto");

  const pickTheme = (t: Theme) => {
    setHtmlAttr("data-theme", t === "system" ? null : t);
    save(THEME_KEY, t === "system" ? null : t);
  };

  const pickUpdown = (u: UpDown) => {
    setHtmlAttr("data-updown", u === "auto" ? null : u);
    save(UPDOWN_KEY, u === "auto" ? null : u);
  };

  const option = (active: boolean) =>
    `min-h-11 rounded-xl border p-3 text-left text-sm font-medium transition ${active ? "border-accent bg-accent-bg/10" : "border-border bg-panel hover:border-faint"}`;

  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">{labels.theme}</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(Object.keys(SWATCH) as Theme[]).map((t) => (
            <button key={t} onClick={() => pickTheme(t)} className={option(theme === t)} aria-pressed={theme === t}>
              <span className="mb-2 flex h-10 overflow-hidden rounded-md border border-border">
                {SWATCH[t].map((c, i) => (
                  <span key={i} className="flex-1" style={{ background: c }} />
                ))}
              </span>
              {labels.themes[t]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1 text-sm font-semibold">{labels.colors}</legend>
        <p className="mb-3 text-xs text-muted">{labels.colorsHint}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {(["auto", "red", "green"] as const).map((u) => (
            <button key={u} onClick={() => pickUpdown(u)} className={option(updown === u)} aria-pressed={updown === u}>
              <span className="mr-2 inline-flex gap-0.5 align-middle" aria-hidden>
                {(u === "red" ? ["#f23645", "#3d85ff"] : u === "green" ? ["#12a88f", "#f23645"] : ["#9aa3b5", "#9aa3b5"]).map((c, i) => (
                  <span key={i} className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
                ))}
              </span>
              {labels.colorModes[u]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-sm font-semibold">{labels.language}</legend>
        <div className="grid grid-cols-2 gap-2">
          {LOCALES.map((l) => (
            <button
              key={l}
              onClick={() => {
                rememberLocale(l);
                router.push(switchLocalePath(pathname, l));
              }}
              className={option(locale === l)}
              aria-pressed={locale === l}
            >
              {LOCALE_META[l].label}
            </button>
          ))}
        </div>
      </fieldset>

      <p className="text-xs text-faint">{labels.savedLocally}</p>
    </div>
  );
}
