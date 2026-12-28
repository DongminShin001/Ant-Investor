import { ChevronDown, Newspaper } from "lucide-react";
import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmt } from "@/i18n/config";
import type { Check, MoveKind } from "@/lib/analysis";
import { fmtDay, fmtNum, fmtSignedPct } from "@/lib/format";
import type { Basis, MoveEvent } from "@/lib/types";
import { IS_SAMPLE } from "@/content/mode";
import type { Correction } from "@/content/types";
import { BasisBadge } from "../Badges";
import { valueText } from "./Checkup";
import { ReportButton } from "./ReportButton";

/** The numbers a beginner can read without knowing trading terms. Easy shows only these. */
const EASY_CHECKS = new Set<Check["key"]>(["volume", "news", "market"]);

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
  basis,
  correction,
  ticker,
  time,
  dict,
  intl,
  locale,
  defaultOpen = false,
}: {
  kind: MoveKind;
  checks: Check[];
  headline: string | null;
  source: MoveEvent["headlineSource"];
  /** Null while there is no explanation yet. */
  basis: Basis | null;
  correction?: Correction;
  ticker: string;
  time: string;
  dict: Dictionary;
  intl: string;
  locale: string;
  defaultOpen?: boolean;
}) {
  const e = dict.stock.evidence;
  return (
    <div className="space-y-1">
    <details className="group rounded-2xl border border-border" open={defaultOpen}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-bold">
        {e.title}
        <ChevronDown className="h-4 w-4 text-faint transition group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-4 border-t border-border px-4 py-4 text-sm">
        {basis && (
          <div className="space-y-1">
            <BasisBadge basis={basis} label={dict.trust.basis[basis].label} />
            <p className="text-xs leading-relaxed text-muted">{dict.trust.basis[basis].hint}</p>
          </div>
        )}
        {correction && (
          <div className="space-y-1 rounded-lg bg-soft p-3 text-on-soft">
            <p className="text-xs font-bold">{fmt(dict.trust.corrected, { date: fmtDay(correction.correctedAt, intl) })}</p>
            <p>
              {dict.trust.before}: <s>{correction.said}</s>
            </p>
          </div>
        )}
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
            <p className="mt-1 text-muted">{basis === null ? dict.stock.whyPending : e.noNews}</p>
          )}
        </div>

        <div>
          <h4 className="text-xs font-semibold text-faint">{e.numbers}</h4>
          <dl className="mt-2 grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
            {checks.map((c) => (
              <div key={c.key} className={`flex justify-between gap-2 ${EASY_CHECKS.has(c.key) ? "" : "easy:hidden"}`}>
                <dt className="text-muted">{dict.diag.checks[c.key]}</dt>
                <dd className="text-right font-medium">{valueText(c, dict, intl)}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="easy:hidden">
          <h4 className="text-xs font-semibold text-faint">{e.decision}</h4>
          <p className="mt-1">{decisionText(kind, checks, dict, intl)}</p>
        </div>

        <p className="text-xs text-faint">{fmt(e.freshness, { time: fmtDay(time, intl) })}</p>
        <Link href={`/${locale}/accuracy`} className="inline-flex min-h-11 items-center text-xs font-bold hover:text-muted">
          {dict.trust.howOften}
        </Link>
      </div>
    </details>
    {basis && <ReportButton ticker={ticker} day={time} locale={locale} labels={dict.trust.report} open={!IS_SAMPLE} />}
    </div>
  );
}
