"use client";

import { useState, type ReactNode } from "react";
import type { CardData } from "@/lib/sample-data";
import { ModeToggle, type Mode } from "./ModeToggle";
import { StockCard } from "./StockCard";
import { UpdatedAgo } from "./UpdatedAgo";

export function Dashboard({
  stocks,
  updatedAt,
  side,
}: {
  stocks: CardData[];
  updatedAt: string;
  side: ReactNode;
}) {
  const [mode, setMode] = useState<Mode>("easy");
  const sorted = [...stocks].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[1fr_320px]">
      <section className="min-w-0">
        <div className="mb-5 rounded-xl border border-border bg-gradient-to-br from-panel-2 to-panel p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-accent">
              Market in one sentence
            </span>
            <UpdatedAgo iso={updatedAt} />
          </div>
          <p className="mt-2 text-lg font-medium leading-snug">
            Sample: tech stocks led a small gain as chip demand news offset softer retail data.
          </p>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Why did it move today?</h2>
            <p className="text-xs text-muted">Biggest movers first. Tap a stock for its long-term chart.</p>
          </div>
          <ModeToggle mode={mode} onChange={setMode} />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {sorted.map((s) => (
            <StockCard key={s.ticker} stock={s} mode={mode} />
          ))}
        </div>
      </section>

      <aside className="space-y-4">{side}</aside>
    </div>
  );
}
