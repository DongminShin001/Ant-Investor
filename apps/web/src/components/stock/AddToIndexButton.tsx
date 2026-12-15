"use client";

import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { FREE_LIMIT, toggleInIndex, useMyIndex } from "@/lib/my-index";

export function AddToIndexButton({
  ticker,
  labels,
}: {
  ticker: string;
  labels: { add: string; added: string; full: string };
}) {
  const tickers = useMyIndex();
  const [full, setFull] = useState(false);
  const inIndex = tickers.includes(ticker);
  return (
    <div className="flex flex-col items-start gap-1">
      <button
        onClick={() => setFull(!toggleInIndex(tickers, ticker))}
        aria-pressed={inIndex}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-bold transition ${
          inIndex ? "border border-border bg-panel text-foreground" : "bg-accent-bg text-on-accent hover:opacity-90"
        }`}
      >
        {inIndex ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        {inIndex ? labels.added : labels.add}
      </button>
      {full && tickers.length >= FREE_LIMIT && !inIndex && <span className="text-xs text-up">{labels.full}</span>}
    </div>
  );
}
