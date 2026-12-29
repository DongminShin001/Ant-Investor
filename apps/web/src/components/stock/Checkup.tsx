import { Activity, BarChart3, Flame, Globe2, Newspaper, TrendingDown, type LucideIcon } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmt } from "@/i18n/config";
import type { Check, CheckStatus } from "@/lib/analysis";
import { fmtNum, fmtSignedPct } from "@/lib/format";

const CHECK_ICON: Record<Check["key"], LucideIcon> = {
  volume: BarChart3,
  news: Newspaper,
  market: Globe2,
  trend: Activity,
  rsi: Flame,
  short: TrendingDown,
};

const STATUS_DOT: Record<CheckStatus, string> = {
  strong: "bg-accent-bg",
  weak: "bg-faint",
  warn: "bg-alert",
  neutral: "bg-border",
};

export function valueText(c: Check, dict: Dictionary, intl: string): string {
  const v = dict.diag.values;
  switch (c.key) {
    case "volume":
      return fmt(v.volume, { x: fmtNum(c.value as number, intl, 1) });
    case "news":
      return c.value ? v.newsYes : v.newsNo;
    case "market":
      return fmt(v.market, { pct: fmtSignedPct(c.value as number, intl) });
    case "trend":
      return c.value ? v.trendAbove : v.trendBelow;
    case "rsi": {
      const n = Math.round(c.value as number);
      return fmt(n > 70 ? v.rsiHot : n < 30 ? v.rsiCold : v.rsiOk, { n });
    }
    case "short":
      return fmt(v.short, { pct: fmtNum(c.value as number, intl, 1) + "%" });
  }
}

/** Glossary entry that explains each signal. */
const CHECK_TERM: Record<Check["key"], keyof Dictionary["learn"]["terms"]> = {
  volume: "volume",
  news: "earnings",
  market: "market",
  trend: "ma200",
  rsi: "rsi",
  short: "shortCovering",
};

/** The six signals behind today's move, each with a one-tap explanation. Advanced only: Easy would need too many new words. */
export function Checkup({ checks, dict, intl }: { checks: Check[]; dict: Dictionary; intl: string }) {
  return (
    <section className="rounded-3xl border border-border bg-panel p-6 easy:hidden">
      <h2 className="text-lg font-black">{dict.stock.checkupTitle}</h2>
      <p className="text-xs text-faint">{dict.stock.checkupHint}</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {checks.map((c) => {
          const Icon = CHECK_ICON[c.key];
          const term = dict.learn.terms[CHECK_TERM[c.key]];
          return (
            <li key={c.key}>
              <details className="group rounded-2xl bg-panel-2 px-4 py-3">
                <summary className="flex cursor-pointer list-none items-center gap-2.5 text-sm">
                  <span className="relative">
                    <Icon className="h-4 w-4 text-muted" aria-hidden />
                    <span className={`absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full ${STATUS_DOT[c.status]}`} />
                  </span>
                  <span className="text-muted">{dict.diag.checks[c.key]}</span>
                  <span className="ml-auto text-right font-semibold">{valueText(c, dict, intl)}</span>
                </summary>
                <p className="mt-2 border-t border-border pt-2 text-xs text-muted">
                  <strong className="text-foreground">{term.term}.</strong> {term.short}
                </p>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
