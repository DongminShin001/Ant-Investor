"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { MoveKind } from "@/lib/analysis";
import { fmtDay } from "@/lib/format";
import type { Basis, Candle, MoveEvent } from "@/lib/types";
import { BasisBadge, KindBadge } from "./Badges";
import { Change } from "./Change";
import { ModeToggle, type Mode, type ModeLabels } from "./ModeToggle";
import { PriceChart } from "./PriceChart";

/**
 * Free users see "why" for the last 30 days; older entries are an Ant Pro teaser.
 * With real data the server must not send locked text at all (blur is only visual).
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
  mode: ModeLabels;
  kinds: Record<MoveKind, string>;
  basis: Record<Basis, string>;
}

export function StockView({
  candles,
  events,
  intl,
  labels,
  evidence,
}: {
  candles: Candle[];
  events: MoveEvent[];
  intl: string;
  labels: StockViewLabels;
  /** "Why we think so" blocks, rendered on the server, keyed by day. */
  evidence: Record<string, ReactNode>;
}) {
  const [selected, setSelected] = useState<string | null>(events[0]?.time ?? null);
  const [mode, setMode] = useState<Mode>("easy");
  const lastDay = candles[candles.length - 1].time;
  const isLocked = (e: MoveEvent) => daysBetween(e.time, lastDay) > FREE_DAYS;

  const select = (time: string) => {
    setSelected(time);
    document.getElementById(`why-${time}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <PriceChart candles={candles} events={events} selected={selected} onSelect={select} intl={intl} hint={labels.markersHint} rangeLabel={labels.chartRange} rangeNames={labels.chartRanges} />

      <section className="flex min-h-0 flex-col rounded-3xl border border-border bg-panel">
        <div className="flex items-center justify-between gap-2 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-lg font-black">{labels.whyTitle}</h2>
            <p className="text-xs text-faint">{labels.whyHint}</p>
          </div>
          <ModeToggle mode={mode} onChange={setMode} labels={labels.mode} />
        </div>
        <ol className="max-h-[560px] flex-1 divide-y divide-border overflow-y-auto">
          {events.map((e) => {
            const locked = isLocked(e);
            const active = e.time === selected;
            return (
              <li key={e.time} id={`why-${e.time}`} className={active ? "bg-panel-2/70" : ""}>
                <button onClick={() => setSelected(e.time)} className="w-full px-4 pt-3 text-left" aria-expanded={active}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={active ? "font-semibold text-foreground" : "text-muted"}>{fmtDay(e.time, intl)}</span>
                    <Change pct={e.changePct} pill />
                  </div>
                </button>
                {locked ? (
                  <div className="relative px-4 pb-3 pt-2">
                    <p className="select-none text-sm blur-sm" aria-hidden>
                      {e.easy}
                    </p>
                    <Link
                      href={labels.proHref}
                      className="absolute inset-0 flex items-center justify-center gap-1.5 text-xs font-bold text-foreground"
                    >
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-panel px-3 py-1.5">
                        <Lock className="h-3.5 w-3.5" aria-hidden /> {labels.proLock}
                      </span>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2 px-4 pb-3 pt-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <KindBadge kind={e.kind} label={labels.kinds[e.kind]} />
                      <BasisBadge basis={e.basis} label={labels.basis[e.basis]} />
                    </div>
                    <p className="text-sm leading-relaxed">{mode === "easy" ? e.easy : e.advanced}</p>
                    {active && evidence[e.time]}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
