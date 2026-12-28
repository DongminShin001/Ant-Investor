import { ChevronDown, Flag, Newspaper } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmt } from "@/i18n/config";
import type { Check, MoveKind } from "@/lib/analysis";
import { fmtDay, fmtNum, fmtSignedPct } from "@/lib/format";
import type { MoveEvent } from "@/lib/types";
import { IS_SAMPLE } from "@/content/mode";
import { valueText } from "./Checkup";

function decisionText(kind: MoveKind, checks: Check[], dict: Dictionary, intl: string) {
  const get = (k: Check["key"]) => checks.find((c) => c.key === k)?.value;
  return fmt(dict.diag.decide[kind], {
    vol: `${fmtNum(get("volume") as number, intl, 1)}×`,
    short: `${fmtNum(get("short") as number, intl, 1)}%`,
    rsi: Math.round(get("rsi") as number),
    market: fmtSignedPct(get("market") as number, intl),
  });
}

/** "Why we think so": the news, numbers and rule behind an explanation. */
export function Evidence({
  kind,
  checks,
  headline,
  source,
  time,
  dict,
  intl,
  pending = false,
  defaultOpen = false,
}: {
  kind: MoveKind;
  checks: Check[];
  headline: string | null;
  source: MoveEvent["headlineSource"];
  time: string;
  dict: Dictionary;
  intl: string;
  /** No explanation has been published for this day yet, which is not the same as no news. */
  pending?: boolean;
  defaultOpen?: boolean;
}) {
  const e = dict.stock.evidence;
  return (
    <details className="group rounded-2xl border border-border" open={defaultOpen}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-bold">
        {e.title}
        <ChevronDown className="h-4 w-4 text-faint transition group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-4 border-t border-border px-4 py-4 text-sm">
        <div>
          <h4 className="text-xs font-semibold text-faint">{e.news}</h4>
          {headline ? (
            <div className="mt-2 flex gap-3 rounded-lg bg-panel-2 p-3">
              <Newspaper className="mt-0.5 h-4 w-4 shrink-0 text-faint" aria-hidden />
              <div>
                <p className="font-medium">{headline}</p>
                <p className="mt-0.5 text-xs text-faint">
                  {source && (
                    <>
                      <a href={source.url} className="underline hover:text-muted" target="_blank" rel="noopener noreferrer">
                        {source.name}
                      </a>
                      {" · "}
                    </>
                  )}
                  {!source && IS_SAMPLE && `${dict.common.sampleSource} · `}
                  {fmtDay(time, intl)}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-1 text-muted">{pending ? dict.stock.whyPending : e.noNews}</p>
          )}
        </div>

        <div>
          <h4 className="text-xs font-semibold text-faint">{e.numbers}</h4>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5">
            {checks.map((c) => (
              <div key={c.key} className="flex justify-between gap-2">
                <dt className="text-muted">{dict.diag.checks[c.key]}</dt>
                <dd className="text-right font-medium">{valueText(c, dict, intl)}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-faint">{e.decision}</h4>
          <p className="mt-1">{decisionText(kind, checks, dict, intl)}</p>
        </div>

        <p className="text-xs text-faint">{fmt(e.freshness, { time: fmtDay(time, intl) })}</p>
        <p className="inline-flex items-center gap-1.5 text-xs text-faint" title={e.reportSoon}>
          <Flag className="h-3.5 w-3.5" aria-hidden />
          {e.report} · {dict.nav.soon}
        </p>
      </div>
    </details>
  );
}
