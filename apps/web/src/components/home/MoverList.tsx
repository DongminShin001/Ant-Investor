import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmtUsd } from "@/lib/format";
import type { CardData } from "@/content/stocks";
import { BasisBadge, KindBadge, WeatherBadge } from "../Badges";
import { NotReady } from "../ContentStatus";
import { Change } from "../Change";
import { MoreList } from "../MoreList";
import { Card, SectionTitle, Swap } from "../ui";

const PHONE_ROWS = 4;
const DESKTOP_ROWS = 10;

export function TickerAvatar({ ticker }: { ticker: string }) {
  return (
    <span className="num flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-panel-2 text-[11px] font-bold tracking-tight">
      {ticker.replace(".", "").slice(0, 4)}
    </span>
  );
}

/**
 * Today's movers: name, price, and "why" with its long-term weather and sources.
 * No daily sparkline on purpose: the long-term weather (Advanced) replaces the daily chart.
 */
export function MoverList({ stocks, dict, locale, intl }: { stocks: CardData[]; dict: Dictionary; locale: string; intl: string }) {
  const sorted = [...stocks].sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
  const h = dict.home2;
  return (
    <Card className="space-y-4 p-5 sm:p-8">
      <SectionTitle title={dict.home.moversTitle} sub={h.moversSub} />
      {sorted.length === 0 && <NotReady dict={dict} />}
      <div className="hidden grid-cols-[minmax(0,24fr)_minmax(0,18fr)_minmax(0,58fr)_16px] gap-4 border-b border-border pb-3 text-sm text-faint md:grid">
        <span>{dict.home.moversHint}</span>
        <span className="text-right">{dict.stock.today}</span>
        <span className="pl-2">{dict.stock.whyTitle}</span>
        <span />
      </div>
      <MoreList
        phone={PHONE_ROWS}
        desktop={DESKTOP_ROWS}
        labels={{ all: fmt(dict.common.showAll, { n: sorted.length }), less: dict.common.less }}
        items={sorted.map((s) => ({
          key: s.ticker,
          node: (
            <Link
              href={`/${locale}/stock/${s.ticker}`}
              className="group grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 py-4 md:grid-cols-[minmax(0,24fr)_minmax(0,18fr)_minmax(0,58fr)_16px] md:items-center"
            >
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-[17px] font-bold">{s.name}</span>
                <span className="num text-sm text-faint">{s.ticker}</span>
              </span>
              <span className="flex flex-col items-end">
                <span className="num font-semibold">{fmtUsd(s.price, intl)}</span>
                <Change pct={s.changePct} />
              </span>
              <span className="col-span-2 flex min-w-0 flex-col gap-1.5 md:col-span-1 md:pl-2">
                <span className="flex flex-wrap gap-1.5 easy:hidden">
                  <KindBadge kind={s.kind} text={dict.diag.kinds[s.kind]} />
                  <WeatherBadge trend={s.trend} label={fmt(h.longWeather, { w: dict.weather[s.trend] })} />
                </span>
                <span className="text-[15px] leading-snug">
                  <Swap easy={s.easy} adv={s.advanced} />
                </span>
                {s.basis ? (
                  <BasisBadge basis={s.basis} label={dict.trust.basis[s.basis].label} />
                ) : (
                  <span className="text-xs text-faint">{h.sourcesPending}</span>
                )}
              </span>
              <ChevronRight className="hidden h-4 w-4 text-faint group-hover:text-foreground md:block" aria-hidden />
            </Link>
          ),
        }))}
      />
      <p className="text-xs text-faint">{dict.common.notAdvice}</p>
    </Card>
  );
}
