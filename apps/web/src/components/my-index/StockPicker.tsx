"use client";

import { Check, Plus } from "lucide-react";
import { FREE_LIMIT, toggleInIndex, useMyIndex } from "@/lib/my-index";

export interface PickerLabels {
  emptyTitle: string;
  steps: string[];
  pick: string;
  limit: string;
}

/** Choose your stocks. Explains itself while nothing is picked. */
export function StockPicker({ stocks, labels: t }: { stocks: { ticker: string; name: string }[]; labels: PickerLabels }) {
  const tickers = useMyIndex();
  const count = stocks.filter((s) => tickers.includes(s.ticker)).length;
  return (
    <section className="rounded-3xl border border-border bg-panel p-5 sm:p-7">
      {count === 0 && (
        <div className="mb-5">
          <h2 className="text-2xl font-black">{t.emptyTitle}</h2>
          <ol className="mt-3 grid gap-2 sm:grid-cols-3">
            {t.steps.map((s, i) => (
              <li key={s} className="flex gap-3 rounded-2xl bg-panel-2 p-4 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-on-ink">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-lg font-bold">{t.pick}</h3>
        <span className="num text-xs text-faint">
          {count}/{FREE_LIMIT}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {stocks.map((s) => {
          const on = tickers.includes(s.ticker);
          const disabled = !on && tickers.length >= FREE_LIMIT;
          return (
            <button
              key={s.ticker}
              onClick={() => toggleInIndex(tickers, s.ticker)}
              disabled={disabled}
              aria-pressed={on}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition disabled:opacity-40 ${
                on ? "border-foreground bg-ink font-bold text-on-ink" : "border-border hover:border-foreground"
              }`}
            >
              {on ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4 text-faint" />}
              {s.name}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-faint">{t.limit}</p>
    </section>
  );
}
