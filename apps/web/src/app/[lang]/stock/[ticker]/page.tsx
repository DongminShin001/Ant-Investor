import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { KindBadge, WeatherBadge } from "@/components/Badges";
import { Change } from "@/components/Change";
import { TickerAvatar } from "@/components/home/MoverList";
import { AddToIndexButton } from "@/components/stock/AddToIndexButton";
import { Checkup } from "@/components/stock/Checkup";
import { Evidence } from "@/components/stock/Evidence";
import { BigPictureCard, HealthCard, ValueCard } from "@/components/stock/LongTermCards";
import { StockView } from "@/components/StockView";
import { UpdatedAgo } from "@/components/UpdatedAgo";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import type { MoveKind } from "@/lib/analysis";
import { fmtUsd } from "@/lib/format";
import { getSampleStock, SAMPLE_TICKERS } from "@/lib/sample-data";

export function generateStaticParams() {
  return SAMPLE_TICKERS.map((ticker) => ({ ticker }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/stock/[ticker]">): Promise<Metadata> {
  const { ticker } = await params;
  const { dict } = await getI18n();
  const s = getSampleStock(ticker, dict);
  return s ? { title: `${s.name} (${s.ticker}) · ${dict.stock.whyTitle}` } : {};
}

export default function StockPage({ params }: PageProps<"/[lang]/stock/[ticker]">) {
  // Params are read inside Suspense so the page shell can show instantly.
  return (
    <Suspense fallback={<div className="mx-auto h-[80vh] w-full max-w-6xl animate-pulse px-4 py-6" />}>
      {params.then(({ ticker }) => (
        <StockContent ticker={ticker} />
      ))}
    </Suspense>
  );
}

async function StockContent({ ticker }: { ticker: string }) {
  const { locale, dict } = await getI18n();
  const s = getSampleStock(ticker, dict);
  if (!s) notFound();
  const intl = LOCALE_META[locale].intl;
  const kinds = Object.fromEntries(Object.entries(dict.diag.kinds).map(([k, v]) => [k, v.label])) as Record<MoveKind, string>;
  const today = s.events[0];
  const evidence = Object.fromEntries(
    s.events.map((e) => [
      e.time,
      <Evidence key={e.time} kind={e.kind} checks={e.checks} headline={e.headline} time={e.time} dict={dict} intl={intl} />,
    ]),
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6">
      <Link href={`/${locale}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ChevronLeft className="h-4 w-4" aria-hidden /> {dict.nav.today}
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <TickerAvatar ticker={s.ticker} />
          <div>
            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{s.name}</h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-muted">
              <span className="font-semibold">{s.ticker}</span>
              <span>{s.sector}</span>
              <WeatherBadge trend={s.trend} label={dict.weather[s.trend]} />
            </div>
          </div>
        </div>
        <AddToIndexButton
          ticker={s.ticker}
          labels={{ add: dict.stock.addToIndex, added: dict.stock.inIndex, full: dict.stock.indexFull }}
        />
      </div>

      <div className="flex flex-wrap items-baseline gap-3">
        <span className="num text-4xl font-bold tracking-tight">{fmtUsd(s.price, intl)}</span>
        <Change pct={s.changePct} pill />
        <UpdatedAgo iso={s.updatedAt} intl={intl} prefix={dict.common.delayed} />
      </div>

      {/* Today: what happened, what kind of move, and the evidence */}
      <section className="space-y-3 rounded-2xl border border-border bg-panel p-5 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-muted">{dict.stock.today}</h2>
          <KindBadge kind={s.kind} label={kinds[s.kind]} size="md" />
        </div>
        <p className="text-lg font-semibold leading-snug sm:text-xl">{s.easy}</p>
        <p className="text-sm text-muted">{dict.diag.kinds[s.kind].explain}</p>
        <Evidence kind={today.kind} checks={today.checks} headline={today.headline} time={today.time} dict={dict} intl={intl} />
        <p className="text-xs text-faint">{dict.common.notAdvice}</p>
      </section>

      {/* Chart + every big-move day */}
      <StockView
        candles={s.candles}
        events={s.events}
        intl={intl}
        evidence={evidence}
        labels={{
          whyTitle: dict.stock.whyTitle,
          whyHint: dict.stock.whyHint,
          markersHint: dict.stock.markersHint,
          proLock: dict.stock.proLock,
          mode: { easy: dict.common.easy, advanced: dict.common.advanced, viewMode: dict.common.viewMode },
          kinds,
        }}
      />

      {/* Long-term view */}
      <h2 className="pt-4 text-lg font-bold">{dict.stock.longTerm}</h2>
      <div className="grid gap-4 md:grid-cols-3">
        <BigPictureCard big={s.big} price={s.price} dict={dict} intl={intl} />
        <ValueCard v={s.valueCheck} dict={dict} intl={intl} />
        <HealthCard h={s.health} dict={dict} intl={intl} />
      </div>

      <Checkup checks={s.checks} dict={dict} intl={intl} />
    </div>
  );
}
