"use client";

import { useState } from "react";
import type { Candle, MoveEvent } from "@/lib/types";
import { Change } from "./Change";
import { ModeToggle, type Mode } from "./ModeToggle";
import { PriceChart } from "./PriceChart";

/**
 * Free users see "why" for the last 30 days; older entries are an Ant Pro teaser.
 * With real data the server must not send locked text at all (blur is only visual).
 */
const FREE_DAYS = 30;

function daysBetween(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86_400_000);
}

function formatDate(time: string) {
  return new Date(`${time}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function StockView({ candles, events }: { candles: Candle[]; events: MoveEvent[] }) {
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
      <PriceChart candles={candles} events={events} selected={selected} onSelect={select} />

      <section className="flex min-h-0 flex-col rounded-xl border border-border bg-panel">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold">Why it moved</h2>
            <p className="text-xs text-faint">Every big-move day, explained</p>
          </div>
          <ModeToggle mode={mode} onChange={setMode} />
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
                  <div className="flex items-center justify-between text-xs">
                    <span className={active ? "font-semibold text-accent" : "text-muted"}>{formatDate(e.time)}</span>
                    <Change pct={e.changePct} pill />
                  </div>
                  {locked ? (
                    <div className="relative mt-2">
                      <p className="select-none text-sm blur-sm" aria-hidden>
                        {e.easy}
                      </p>
                      <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-accent">
                        🔒 Full history with Ant Pro
                      </span>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm leading-relaxed">{mode === "easy" ? e.easy : e.advanced}</p>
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
