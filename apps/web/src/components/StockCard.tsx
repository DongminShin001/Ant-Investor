import Link from "next/link";
import type { MoveKind, Trend } from "@/lib/analysis";
import { fmtUsd } from "@/lib/format";
import type { CardData } from "@/lib/sample-data";
import { KindBadge, WEATHER_ICON } from "./Badges";
import { Change } from "./Change";
import { Sparkline } from "./Sparkline";

export interface CardLabels {
  kinds: Record<MoveKind, string>;
  weather: Record<Trend, string>;
}

export function StockCard({
  stock,
  mode,
  href,
  intl,
  labels,
}: {
  stock: CardData;
  mode: "easy" | "advanced";
  href: string;
  intl: string;
  labels: CardLabels;
}) {
  const up = stock.changePct >= 0;
  return (
    <Link
      href={href}
      className="group flex flex-col gap-3 rounded-xl border border-border bg-panel p-4 transition hover:border-faint hover:bg-panel-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold tracking-wide">{stock.ticker}</span>
            <span className="truncate text-xs text-muted">{stock.name}</span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="num text-lg font-semibold">{fmtUsd(stock.price, intl)}</span>
            <Change pct={stock.changePct} />
          </div>
        </div>
        <Sparkline values={stock.spark} up={up} />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <KindBadge kind={stock.kind} label={labels.kinds[stock.kind]} />
        <span className="inline-flex items-center gap-1 rounded-md bg-panel-2 px-1.5 py-0.5 text-[11px] text-muted group-hover:bg-background">
          <span aria-hidden>{WEATHER_ICON[stock.trend]}</span>
          {labels.weather[stock.trend]}
        </span>
      </div>

      <p className="text-sm leading-relaxed">{mode === "easy" ? stock.easy : stock.advanced}</p>
    </Link>
  );
}
