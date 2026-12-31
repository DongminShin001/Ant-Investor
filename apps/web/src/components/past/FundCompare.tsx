"use client";

import { useState } from "react";
import { FUND_MONTHS } from "@/lib/past-markets";
import { CompareChart, type CompareLabels, type CompareLine } from "./CompareChart";

/** Funds side by side; the buttons choose where every line starts. */
export function FundCompare({ starts, labels, startFrom, intl }: { starts: { key: string; name: string; lines: CompareLine[] }[]; labels: CompareLabels; startFrom: string; intl: string }) {
  const [key, setKey] = useState(starts[0].key);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={startFrom}>
        <span className="mr-1 text-sm text-faint">{startFrom}</span>
        {starts.map((s) => (
          <button
            key={s.key}
            onClick={() => setKey(s.key)}
            aria-pressed={s.key === key}
            className={`min-h-11 rounded-full border px-4 text-sm font-bold ${s.key === key ? "border-ink bg-ink text-on-ink" : "border-border text-muted hover:border-foreground"}`}
          >
            {s.name}
          </button>
        ))}
      </div>
      <CompareChart lines={starts.find((s) => s.key === key)!.lines} months={FUND_MONTHS} marks={[6, 12, 24]} labels={labels} intl={intl} />
    </div>
  );
}
