"use client";

import { Check, Plus, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { MoveKind } from "@/lib/analysis";
import { basketSeries, dollarCostAverage, normalize, pctReturn } from "@/lib/index-math";
import { fmtSignedPct, fmtUsd } from "@/lib/format";
import { FREE_LIMIT, toggleInIndex, useMyIndex } from "@/lib/my-index";
import type { CardData, IndexData } from "@/content/stocks";
import { fmt } from "@/i18n/config";
import type { Trend } from "@/lib/analysis";
import { KindBadge, ValueBadge, WeatherIcon } from "../Badges";
import { JournalNote, type JournalLabels } from "../journal/JournalNotes";
import { Change } from "../Change";
import { TickerAvatar } from "../home/MoverList";
import { IndexChart } from "./IndexChart";

type Period = "y1" | "y3";
const PERIOD_DAYS: Record<Period, number> = { y1: 252, y3: Infinity };
const AMOUNTS = [100, 300, 500, 1000];

export interface MyIndexLabels {
  t: Dictionary["myIndex"];
  valueLabels: Dictionary["value"]["labels"];
  kinds: Record<MoveKind, string>;
  ms: Dictionary["myStocks"];
  journal: JournalLabels;
  weather: Record<Trend, string>;
  /** Show returns in won too (Korean readers). */
  showWon: boolean;
  /** USD/KRW change today, %. Negative = the won got stronger. */
  fxPct: number;
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" className="flex rounded-full bg-panel-2 p-1 text-sm">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-9 rounded-full px-3.5 font-bold ${value === o.value ? "bg-panel text-foreground" : "text-muted"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function MyIndexApp({
  data,
  cards,
  locale,
  intl,
  labels,
}: {
  data: IndexData;
  cards: CardData[];
  locale: string;
  intl: string;
  labels: MyIndexLabels;
}) {
  const { t } = labels;
  const tickers = useMyIndex();
  const [period, setPeriod] = useState<Period>("y1");
  const [monthly, setMonthly] = useState(300);
  const picked = data.stocks.filter((s) => tickers.includes(s.ticker));

  const perf = useMemo(() => {
    if (picked.length === 0) return null;
    const start = Math.max(0, data.days.length - Math.min(PERIOD_DAYS[period], data.days.length));
    const mine = basketSeries(picked.map((s) => s.closes), start);
    const market = normalize(data.benchmark, start);
    return {
      days: data.days.slice(start),
      mine,
      market,
      mineRet: pctReturn(mine),
      marketRet: pctReturn(market),
      dcaMine: dollarCostAverage(mine, monthly),
      dcaMarket: dollarCostAverage(market, monthly),
    };
  }, [picked, data, period, monthly]);

  const periodOptions = [
    { value: "y1" as const, label: t.periods.y1 },
    { value: "y3" as const, label: t.periods.y3 },
  ];

  return (
    <div className="space-y-4">
      {/* My stocks' weather: weather first, price second, with why I bought */}
      {picked.length > 0 && (
        <section className="space-y-4 rounded-3xl border border-border bg-panel p-5 sm:p-7">
          <div className="space-y-1">
            <h2 className="text-xl font-black sm:text-2xl">{labels.ms.weatherTitle}</h2>
            <p className="text-sm text-faint">{labels.ms.weatherIntro}</p>
          </div>
          {labels.showWon && (
            <p className="rounded-2xl bg-panel-2 px-4 py-3 text-sm leading-relaxed">
              {fmt(labels.ms.fxNote, {
                pct: fmtSignedPct(labels.fxPct, intl),
                effect: labels.fxPct < 0 ? labels.ms.fxLower : labels.ms.fxHigher,
              })}
            </p>
          )}
          <ul className="divide-y divide-border">
            {cards
              .filter((c) => tickers.includes(c.ticker))
              .map((c) => {
                const won = ((1 + c.changePct / 100) * (1 + labels.fxPct / 100) - 1) * 100;
                return (
                  <li key={c.ticker} className="space-y-2.5 py-4">
                    <div className="flex items-center gap-3">
                      <Link href={`/${locale}/stock/${c.ticker}`} className="flex min-w-0 flex-1 items-center gap-3">
                        <TickerAvatar ticker={c.ticker} />
                        <span className="min-w-0">
                          <span className="block font-bold">{c.name}</span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-sm font-bold">
                            <WeatherIcon trend={c.trend} className="h-4 w-4" /> {labels.weather[c.trend]}
                          </span>
                        </span>
                      </Link>
                      <span className="flex flex-col items-end text-sm">
                        <Change pct={c.changePct} />
                        {labels.showWon && (
                          <span className="num text-xs text-faint">
                            {labels.ms.inWon} {fmtSignedPct(won, intl)}
                          </span>
                        )}
                      </span>
                      <button
                        onClick={() => toggleInIndex(tickers, c.ticker)}
                        aria-label={`${t.remove} ${c.ticker}`}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-faint hover:bg-panel-2 hover:text-foreground"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pl-14">
                      {c.value && <ValueBadge level={c.value} label={labels.valueLabels[c.value]} />}
                      <KindBadge kind={c.kind} label={labels.kinds[c.kind]} />
                    </div>
                    <div className="pl-14">
                      <JournalNote ticker={c.ticker} labels={labels.journal} />
                    </div>
                  </li>
                );
              })}
          </ul>
        </section>
      )}

      {/* Picker */}
      <section className="rounded-3xl border border-border bg-panel p-5 sm:p-7">
        {picked.length === 0 && (
          <div className="mb-5">
            <h2 className="text-2xl font-black">{t.emptyTitle}</h2>
            <ol className="mt-3 grid gap-2 sm:grid-cols-3">
              {t.steps.map((s, i) => (
                <li key={s} className="flex gap-3 rounded-2xl bg-panel-2 p-4 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-on-ink">
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-lg font-bold">{t.pick}</h3>
          <span className="num text-xs text-faint">
            {picked.length}/{FREE_LIMIT}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {data.stocks.map((s) => {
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

      {perf && (
        <>
          {/* Performance vs market */}
          <section className="rounded-3xl border border-border bg-panel p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-black">{t.perfTitle}</h2>
              <Segmented value={period} options={periodOptions} onChange={setPeriod} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-cream p-4">
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                  <span className="h-0.5 w-4 rounded bg-accent-bg" /> {t.yours}
                </dt>
                <dd className="mt-1">
                  <Change pct={perf.mineRet} />
                </dd>
              </div>
              <div className="rounded-2xl bg-panel-2 p-4">
                <dt className="flex items-center gap-1.5 text-xs font-semibold text-muted">
                  <span className="h-0.5 w-4 border-t-2 border-dashed border-muted" /> {t.sp500}
                </dt>
                <dd className="mt-1">
                  <Change pct={perf.marketRet} />
                </dd>
              </div>
            </dl>
            <div className="mt-4">
              <IndexChart days={perf.days} mine={perf.mine} market={perf.market} intl={intl} />
            </div>
          </section>

          {/* Monthly buying */}
          <section className="rounded-3xl border border-border bg-panel p-5 sm:p-7">
            <h2 className="text-lg font-black">{t.dca.title}</h2>
            <p className="mt-0.5 text-sm text-muted">{t.dca.hint}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
              <span className="text-muted">{t.dca.monthly}</span>
              <Segmented
                value={String(monthly)}
                options={AMOUNTS.map((a) => ({ value: String(a), label: `$${a}` }))}
                onChange={(v) => setMonthly(Number(v))}
              />
              <span className="text-muted">{t.dca.period}</span>
              <Segmented value={period} options={periodOptions} onChange={setPeriod} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-panel-2 p-4">
                <dt className="text-xs text-faint">{t.dca.invested}</dt>
                <dd className="num mt-1 text-lg font-bold">{fmtUsd(perf.dcaMine.invested, intl)}</dd>
              </div>
              <div className="rounded-2xl bg-cream p-4">
                <dt className="text-xs text-faint">
                  {t.dca.worth} · {t.yours}
                </dt>
                <dd className="num mt-1 text-lg font-bold">{fmtUsd(perf.dcaMine.worth, intl)}</dd>
                <dd className="text-xs">
                  <Change pct={(perf.dcaMine.worth / perf.dcaMine.invested - 1) * 100} />
                </dd>
              </div>
              <div className="rounded-2xl bg-panel-2 p-4">
                <dt className="text-xs text-faint">
                  {t.dca.worth} · {t.sp500}
                </dt>
                <dd className="num mt-1 text-lg font-bold">{fmtUsd(perf.dcaMarket.worth, intl)}</dd>
                <dd className="text-xs text-muted">
                  {fmtSignedPct((perf.dcaMarket.worth / perf.dcaMarket.invested - 1) * 100, intl)}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-faint">{t.dca.note}</p>
          </section>
        </>
      )}

      <p className="px-1 text-xs text-faint">{t.saved}</p>
    </div>
  );
}
