import Link from "next/link";
import type { CardData } from "@/lib/sample-data";
import { Change } from "./Change";
import { Sparkline } from "./Sparkline";

export function StockCard({ stock, mode }: { stock: CardData; mode: "easy" | "advanced" }) {
  const up = stock.changePct >= 0;
  return (
    <Link
      href={`/stock/${stock.ticker}`}
      className="group block rounded-xl border border-border bg-panel p-4 transition hover:border-faint hover:bg-panel-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold tracking-wide">{stock.ticker}</span>
            <span className="truncate text-xs text-muted">{stock.name}</span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="num text-lg font-semibold">${stock.price.toFixed(2)}</span>
            <Change pct={stock.changePct} />
          </div>
        </div>
        <Sparkline values={stock.spark} up={up} />
      </div>

      <p className="mt-3 text-sm leading-relaxed">
        <span className="mr-1.5 rounded bg-panel-2 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent group-hover:bg-background">
          Why
        </span>
        {stock.easySummary}
      </p>

      {mode === "advanced" && (
        <div className="mt-3 border-t border-border pt-3 text-sm">
          <p className="text-muted">{stock.advancedSummary}</p>
          <ul className="mt-2 space-y-1">
            {stock.drivers.map((d) => (
              <li key={d} className="flex gap-2 text-muted">
                <span className="text-accent">•</span>
                {d}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Link>
  );
}
