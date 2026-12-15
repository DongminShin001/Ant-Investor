"use client";

import { useState } from "react";
import type { StockSummary } from "@/lib/types";
import { StockCard } from "./StockCard";

type Mode = "easy" | "advanced";

export function Dashboard({ stocks }: { stocks: StockSummary[] }) {
  const [mode, setMode] = useState<Mode>("easy");

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-6 py-8 lg:grid-cols-[1fr_300px]">
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">Why did it move today?</h2>
          <div
            role="radiogroup"
            aria-label="View mode"
            className="flex rounded-full bg-black/5 p-1 text-sm"
          >
            {(["easy", "advanced"] as const).map((m) => (
              <button
                key={m}
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-full px-4 py-1 capitalize transition ${
                  mode === m ? "bg-card font-semibold shadow-sm" : "text-muted"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {stocks.map((s) => (
            <StockCard key={s.ticker} stock={s} mode={mode} />
          ))}
        </div>
      </section>

      <aside className="space-y-4">
        {["Ant Mood Meter", "Macro at a glance", "Economic calendar"].map((t) => (
          <div
            key={t}
            className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/5"
          >
            <h3 className="font-semibold">{t}</h3>
            <p className="mt-1 text-sm text-muted">Coming in Phase 3.</p>
          </div>
        ))}
      </aside>
    </div>
  );
}
