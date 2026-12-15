import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmtUsd } from "@/lib/format";
import type { CardData } from "@/lib/sample-data";
import { KindBadge, WeatherIcon } from "../Badges";
import { Change } from "../Change";
import { Sparkline } from "../Sparkline";

export function TickerAvatar({ ticker }: { ticker: string }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-panel-2 text-[11px] font-bold tracking-tight">
      {ticker.slice(0, 4)}
    </span>
  );
}

/** Today's movers as a calm list: one row per stock, the "why" right under the name. */
export function MoverList({ stocks, dict, locale, intl }: { stocks: CardData[]; dict: Dictionary; locale: string; intl: string }) {
  const sorted = [...stocks].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
  return (
    <section className="rounded-2xl border border-border bg-panel shadow-card">
      <div className="flex items-baseline justify-between px-4 pb-2 pt-4 sm:px-5">
        <h2 className="text-lg font-bold">{dict.home.moversTitle}</h2>
        <span className="text-xs text-faint">{dict.home.moversHint}</span>
      </div>
      <ul className="divide-y divide-border">
        {sorted.map((s) => (
          <li key={s.ticker}>
            <Link href={`/${locale}/stock/${s.ticker}`} className="group flex gap-3 px-4 py-3.5 transition hover:bg-panel-2/60 sm:px-5">
              <TickerAvatar ticker={s.ticker} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-xs text-faint">{s.ticker}</span>
                  <WeatherIcon trend={s.trend} className="h-3.5 w-3.5" />
                </div>
                <p className="mt-0.5 line-clamp-2 text-sm text-muted">{s.easy}</p>
                <div className="mt-1.5">
                  <KindBadge kind={s.kind} label={dict.diag.kinds[s.kind].label} />
                </div>
              </div>
              <div className="hidden self-center md:block">
                <Sparkline values={s.spark} up={s.spark[s.spark.length - 1] >= s.spark[0]} />
              </div>
              <div className="flex shrink-0 flex-col items-end justify-center gap-1">
                <span className="num text-sm font-semibold">{fmtUsd(s.price, intl)}</span>
                <Change pct={s.changePct} pill />
              </div>
              <ChevronRight className="hidden h-4 w-4 self-center text-faint group-hover:text-muted sm:block" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
