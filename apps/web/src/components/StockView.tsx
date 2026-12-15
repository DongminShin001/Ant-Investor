"use client";

import { useState } from "react";
import type { MoveKind } from "@/lib/analysis";
import { fmtDay } from "@/lib/format";
import type { Candle, MoveEvent } from "@/lib/types";
import { KindBadge } from "./Badges";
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
  proLock: string;
  mode: ModeLabels;
  kinds: Record<MoveKind, string>;
}

export function StockView({
  candles,
  events,
  intl,
  labels,
}: {
  candles: Candle[];
  events: MoveEvent[];
  intl: string;
  labels: StockViewLabels;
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
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <PriceChart candles={candles} events={events} selected={selected} onSelect={select} intl={intl} hint={labels.markersHint} />

      <section className="flex min-h-0 flex-col rounded-xl border border-border bg-panel">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">{labels.whyTitle}</h2>
            <p className="text-xs text-faint">{labels.whyHint}</p>
          </div>
          <ModeToggle mode={mode} onChange={setMode} labels={labels.mode} />
        </div>
        <ol className="max-h-[440px] flex-1 divide-y divide-border overflow-y-auto">
          {events.map((e) => {
            const locked = isLocked(e);
            const active = e.time === selected;
            return (
              <li key={e.time} id={`why-${e.time}`}>
                <button
                  onClick={() => setSelected(e.time)}
                  className={`w-full px-4 py-3 text-left transition ${active ? "bg-panel-2" : "hover:bg-panel-2/60"}`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={active ? "font-semibold text-accent" : "text-muted"}>{fmtDay(e.time, intl)}</span>
                    <Change pct={e.changePct} pill />
                  </div>
                  {locked ? (
                    <div className="relative mt-2">
                      <p className="select-none text-sm blur-sm" aria-hidden>
                        {e.easy}
                      </p>
                      <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-accent">
                        🔒 {labels.proLock}
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="mt-2">
                        <KindBadge kind={e.kind} label={labels.kinds[e.kind]} />
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed">{mode === "easy" ? e.easy : e.advanced}</p>
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
