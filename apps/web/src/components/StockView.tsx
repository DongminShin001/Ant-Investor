"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmt } from "@/i18n/config";
import { fmtDay } from "@/lib/format";
import type { Basis, Candle, MoveEvent } from "@/lib/types";
import { BasisBadge, KindBadge } from "./Badges";
import { Change } from "./Change";
import { PriceChart } from "./PriceChart";

/**
 * Free users see "why" for the last 30 days; older entries are an Ant Pro teaser.
 * Only their number is shown. With real data the server must not send their text at all.
 */
const FREE_DAYS = 30;

function daysBetween(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000);
}

export interface StockViewLabels {
  whyTitle: string;
  whyHint: string;
  markersHint: string;
  chartRange: string;
  chartRanges: string[];
  proLock: string;
  proHref: string;
  noOlder: string;
  kinds: Dictionary["diag"]["kinds"];
  basis: Record<Basis, string>;
}

export function StockView({
  candles,
  events,
  today,
  intl,
  labels,
  evidence,
}: {
  candles: Candle[];
  /** Every big-move day, newest first. */
  events: MoveEvent[];
  /** The day the page already explains above the chart; it is not repeated in the list. */
  today: string;
  intl: string;
  labels: StockViewLabels;
  /** "Why we think so" blocks, rendered on the server, keyed by day. */
  evidence: Record<string, ReactNode>;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const lastDay = candles[candles.length - 1].time;
  const older = events.filter((e) => e.time !== today);
  const open = older.filter((e) => daysBetween(e.time, lastDay) <= FREE_DAYS);
  const locked = older.length - open.length;

  const select = (time: string) => {
    setSelected(time);
    const row = document.getElementById(`why-${time}`) ?? document.getElementById("why-locked");
    row?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <PriceChart candles={candles} events={events} selected={selected} onSelect={select} intl={intl} hint={labels.markersHint} rangeLabel={labels.chartRange} rangeNames={labels.chartRanges} />

      <section className="flex min-h-0 flex-col rounded-3xl border border-border bg-panel">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-lg font-black">{labels.whyTitle}</h2>
          <p className="text-xs text-faint">{labels.whyHint}</p>
        </div>
        <ol className="max-h-[560px] flex-1 divide-y divide-border overflow-y-auto">
          {open.map((e) => {
            const active = e.time === selected;
            return (
              <li key={e.time} id={`why-${e.time}`} className={active ? "bg-panel-2/70" : ""}>
                <button onClick={() => setSelected(active ? null : e.time)} className="w-full px-5 pt-3 text-left" aria-expanded={active}>
                  <span className="flex items-center justify-between gap-2 text-xs">
                    <span className={active ? "font-semibold text-foreground" : "text-muted"}>{fmtDay(e.time, intl)}</span>
                    <Change pct={e.changePct} pill />
                  </span>
                </button>
                <div className="space-y-2 px-5 pb-3 pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <KindBadge kind={e.kind} text={labels.kinds[e.kind]} />
                    <BasisBadge basis={e.basis} label={labels.basis[e.basis]} />
                  </div>
                  <p className="text-sm leading-relaxed adv:hidden">{e.easy}</p>
                  <p className="text-sm leading-relaxed easy:hidden">{e.advanced}</p>
                  {active && evidence[e.time]}
                </div>
              </li>
            );
          })}
          {older.length === 0 && <li className="px-5 py-4 text-sm text-muted">{labels.noOlder}</li>}
          {locked > 0 && (
            <li id="why-locked">
              <Link href={labels.proHref} className="flex min-h-12 items-center gap-2 px-5 py-3 text-sm font-bold hover:text-muted">
                <Lock className="h-4 w-4 shrink-0" aria-hidden /> {fmt(labels.proLock, { n: locked })}
              </Link>
            </li>
          )}
        </ol>
      </section>
    </div>
  );
}
