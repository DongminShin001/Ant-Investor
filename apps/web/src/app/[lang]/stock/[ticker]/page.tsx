import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MarkToday } from "@/components/account/CloudSync";
import { BasisBadge, KindBadge } from "@/components/Badges";
import { Change } from "@/components/Change";
import { AddToIndexButton } from "@/components/stock/AddToIndexButton";
import { Checkup } from "@/components/stock/Checkup";
import { Evidence } from "@/components/stock/Evidence";
import { FilingsCard } from "@/components/stock/FilingsCard";
import { BigPictureCard, HealthCard, ValueCard } from "@/components/stock/LongTermCards";
import { stockNewsMetadata, StockNewsPage } from "@/components/news/StockNewsPage";
import { StockView } from "@/components/StockView";
import { DataAge, NotReady } from "@/components/ContentStatus";
import { readPiece } from "@/content";
import { SHOW_PRICES } from "@/content/mode";
import { getStock } from "@/content/stocks";
import type { Basis } from "@/lib/types";
import { DEFAULT_LOCALE, fmt, LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import type { MoveKind } from "@/lib/analysis";
import { fmtDay, fmtSignedPct, fmtUsd } from "@/lib/format";
import { pageAlternates } from "@/lib/site";
import { stockName } from "@/lib/universe";

export async function generateStaticParams() {
  const tickers = await readPiece("tickers", DEFAULT_LOCALE);
  // Next.js needs at least one; before the first publish this builds one "not found" page.
  return tickers?.value.length ? tickers.value.map(({ ticker }) => ({ ticker })) : [{ ticker: "-" }];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/stock/[ticker]">): Promise<Metadata> {
  const { ticker } = await params;
  if (!SHOW_PRICES) return stockNewsMetadata(ticker);
  const { locale, dict } = await getI18n();
  const s = await getStock(ticker, dict);
  if (!s) return {};
  // The question people type into a search engine, answered in the description.
  const title = fmt(dict.seo[direction(s.changePct)], { name: stockName(s, locale), ticker: s.ticker });
  return {
    title,
    description: `${fmtDay(s.today.time, LOCALE_META[locale].intl)}: ${s.easy}`,
    alternates: pageAlternates(`/stock/${s.ticker}`, locale),
  };
}

const direction = (pct: number) => (pct > 0 ? "up" : pct < 0 ? "down" : "flat");

export default function StockPage({ params }: PageProps<"/[lang]/stock/[ticker]">) {
  // Params are read inside Suspense so the page shell can show instantly.
  return (
    <Suspense fallback={<div className="mx-auto h-[80vh] w-full max-w-6xl animate-pulse px-4 py-6" />}>
      {params.then(({ ticker }) => (SHOW_PRICES ? <StockContent ticker={ticker} /> : <StockNewsPage ticker={ticker} />))}
    </Suspense>
  );
}

async function StockContent({ ticker }: { ticker: string }) {
  const { locale, dict } = await getI18n();
  const s = await getStock(ticker, dict);
  if (!s) notFound();
  const intl = LOCALE_META[locale].intl;
  const kinds = Object.fromEntries(Object.entries(dict.diag.kinds).map(([k, v]) => [k, v.label])) as Record<MoveKind, string>;
  const { today } = s;
  const name = stockName(s, locale);
  const evidence = Object.fromEntries(
    s.events.map((e) => [
      e.time,
      <Evidence key={e.time} kind={e.kind} checks={e.checks} headline={e.headline} source={e.headlineSource} basis={e.basis} correction={s.corrections.get(e.time)} ticker={s.ticker} time={e.time} dict={dict} intl={intl} locale={locale} />,
    ]),
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7 px-4 pb-16 pt-6 sm:px-8 sm:pt-8">
      <MarkToday />
      <Link href={`/${locale}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="h-4 w-4" aria-hidden /> {dict.nav.today}
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="num rounded-md bg-ink px-2.5 py-1 text-[15px] font-bold text-on-ink">{s.ticker}</span>
            <span className="text-[15px] text-faint">{s.sector}</span>
          </div>
          <h1 className="text-4xl font-black leading-tight tracking-tight sm:text-[44px]">{name}</h1>
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="num text-4xl font-bold tracking-tight sm:text-5xl">{fmtUsd(s.price, intl)}</span>
            <span className="text-lg">
              <Change pct={s.changePct} />
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <DataAge iso={s.updatedAt} intl={intl} dict={dict} />
            <AddToIndexButton
              ticker={s.ticker}
              labels={{ add: dict.stock.addToIndex, added: dict.stock.inIndex, full: dict.stock.indexFull }}
            />
          </div>
        </div>
      </div>

      {/* Long-term weather first */}
      <BigPictureCard big={s.big} price={s.price} dict={dict} intl={intl} locale={locale} />

      {/* Today: what happened, what kind of move, and the evidence */}
      <section className="space-y-3 rounded-3xl border border-border bg-panel p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="w-full text-sm font-bold text-faint">
            {fmt(dict.seo[`${direction(s.changePct)}On`], { name, date: fmtDay(today.time, intl) })}
          </h2>
          <KindBadge kind={s.kind} label={kinds[s.kind]} size="md" />
          {today.basis && <BasisBadge basis={today.basis} label={dict.trust.basis[today.basis].label} />}
        </div>
        <p className="text-[15px] font-medium">
          {fmt(dict.diag.scope[today.scope], {
            pct: fmtSignedPct(today.changePct, intl),
            market: fmtSignedPct(today.checks.find((c) => c.key === "market")?.value as number, intl),
          })}
        </p>
        <p className="text-xl font-bold leading-snug sm:text-2xl">{today.basis === "none" ? dict.stock.unknownTitle : s.easy}</p>
        {today.basis === "none" && <p className="text-[15px]">{dict.stock.unknownBody}</p>}
        <p className="text-[15px] text-muted">
          {today.basis === "none" && `${dict.stock.numbersOnly} `}
          {dict.diag.kinds[s.kind].explain}
        </p>
        <Evidence kind={today.kind} checks={today.checks} headline={today.headline} source={today.headlineSource} basis={today.basis} correction={s.corrections.get(today.time)} ticker={s.ticker} time={today.time} dict={dict} intl={intl} locale={locale} />
        <p className="text-xs text-faint">{dict.common.notAdvice}</p>
      </section>

      <FilingsCard filings={s.filings} dict={dict} intl={intl} />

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
          chartRange: dict.stock.chartRange,
          chartRanges: dict.stock.chartRanges,
          proLock: dict.stock.proLock,
          proHref: `/${locale}/pro`,
          mode: { easy: dict.common.easy, advanced: dict.common.advanced, viewMode: dict.common.viewMode },
          kinds,
          basis: Object.fromEntries(Object.entries(dict.trust.basis).map(([k, v]) => [k, v.label])) as Record<Basis, string>,
        }}
      />

      {/* Long-term view */}
      <h2 className="pt-2 text-xl font-black tracking-tight sm:text-2xl">{dict.stock.longTerm}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {s.health ? (
          <>
            <ValueCard v={s.health.valueCheck} dict={dict} intl={intl} />
            <HealthCard h={s.health.health} dict={dict} intl={intl} />
          </>
        ) : (
          <NotReady dict={dict} />
        )}
      </div>

      <Checkup checks={today.checks} dict={dict} intl={intl} />
    </div>
  );
}
