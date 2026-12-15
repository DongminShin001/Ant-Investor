"use client";

import { useState } from "react";
import type { CardData } from "@/lib/sample-data";
import { ModeToggle, type Mode, type ModeLabels } from "../ModeToggle";
import { StockCard, type CardLabels } from "../StockCard";

export function Movers({
  stocks,
  locale,
  intl,
  title,
  hint,
  modeLabels,
  cardLabels,
}: {
  stocks: CardData[];
  locale: string;
  intl: string;
  title: string;
  hint: string;
  modeLabels: ModeLabels;
  cardLabels: CardLabels;
}) {
  const [mode, setMode] = useState<Mode>("easy");
  const sorted = [...stocks].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          <p className="text-xs text-muted">{hint}</p>
        </div>
        <ModeToggle mode={mode} onChange={setMode} labels={modeLabels} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {sorted.map((s) => (
          <StockCard
            key={s.ticker}
            stock={s}
            mode={mode}
            href={`/${locale}/stock/${s.ticker}`}
            intl={intl}
            labels={cardLabels}
          />
        ))}
      </div>
    </section>
  );
}
