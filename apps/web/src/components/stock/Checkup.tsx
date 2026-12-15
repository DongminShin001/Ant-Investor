import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmt } from "@/i18n/config";
import type { Check, CheckStatus, MoveKind } from "@/lib/analysis";
import { fmtNum, fmtSignedPct } from "@/lib/format";
import { KindBadge } from "../Badges";

const STATUS_ICON: Record<CheckStatus, { icon: string; cls: string }> = {
  strong: { icon: "●", cls: "text-accent" },
  weak: { icon: "○", cls: "text-faint" },
  warn: { icon: "▲", cls: "text-up" },
  neutral: { icon: "–", cls: "text-muted" },
};

function valueText(c: Check, dict: Dictionary, intl: string): string {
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

/** Glossary entry that explains each check. */
const CHECK_TERM: Record<Check["key"], keyof Dictionary["learn"]["terms"]> = {
  volume: "volume",
  news: "earnings",
  market: "market",
  trend: "ma200",
  rsi: "rsi",
  short: "shortCovering",
};

/** "Today's move check-up": what kind of move, and the signals behind it. */
export function Checkup({ kind, checks, dict, intl }: { kind: MoveKind; checks: Check[]; dict: Dictionary; intl: string }) {
  const k = dict.diag.kinds[kind];
  return (
    <section className="rounded-xl border border-border bg-panel p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">{dict.stock.checkupTitle}</h2>
        <span className="text-[10px] uppercase tracking-wider text-faint">{dict.common.sample}</span>
      </div>
      <p className="text-xs text-faint">{dict.stock.checkupHint}</p>

      <div className="mt-3 rounded-lg bg-panel-2 p-3">
        <KindBadge kind={kind} label={k.label} />
        <p className="mt-2 text-sm leading-relaxed">{k.explain}</p>
      </div>

      <ul className="mt-3 grid gap-x-4 sm:grid-cols-2">
        {checks.map((c) => {
          const s = STATUS_ICON[c.status];
          const term = dict.learn.terms[CHECK_TERM[c.key]];
          return (
            <li key={c.key} className="border-b border-border py-2 last:border-0 sm:[&:nth-last-child(2)]:border-0">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm">
                  <span aria-hidden className={`w-3 text-center ${s.cls}`}>{s.icon}</span>
                  <span className="text-muted">{dict.diag.checks[c.key]}</span>
                  <span className="ml-auto text-right font-medium">{valueText(c, dict, intl)}</span>
                  <span aria-hidden className="text-faint transition group-open:rotate-90">›</span>
                </summary>
                <p className="mt-1 pl-5 text-xs text-faint">
                  <strong className="text-muted">{term.term}:</strong> {term.short}
                </p>
              </details>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[11px] text-faint">{dict.common.notAdvice}</p>
    </section>
  );
}
