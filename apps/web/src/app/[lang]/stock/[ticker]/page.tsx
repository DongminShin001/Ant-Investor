import type { Metadata } from "next";
import { MarkToday } from "@/components/account/CloudSync";
import { BasisBadge, KindBadge } from "@/components/Badges";
import { Change } from "@/components/Change";
import { AddToIndexButton } from "@/components/stock/AddToIndexButton";
import { Checkup } from "@/components/stock/Checkup";
import { Evidence } from "@/components/stock/Evidence";
import { FilingsCard } from "@/components/stock/FilingsCard";
import { BigPictureCard, ValueCard } from "@/components/stock/LongTermCards";
import { stockNewsMetadata, StockNewsPage } from "@/components/news/StockNewsPage";
import { HealthCard } from "@/components/stock/HealthCard";
import { PeerCard } from "@/components/stock/PeerCard";
import { StockJsonLd } from "@/components/stock/StockJsonLd";
import { StockTopBar } from "@/components/stock/StockTopBar";
import { StockView } from "@/components/StockView";
import { DataAge, NotReady } from "@/components/ContentStatus";
import { readPiece } from "@/content";
import { SHOW_PRICES } from "@/content/mode";
import { getStock } from "@/content/stocks";
import type { Basis } from "@/lib/types";
import { Swap } from "@/components/ui";
import { DEFAULT_LOCALE, fmt, LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { fmtDay, fmtSignedPct, fmtUsd } from "@/lib/format";
import { pageMeta } from "@/lib/page-meta";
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
  if (!s) return stockNewsMetadata(ticker);
  // The question people type into a search engine, answered in the description.
  const title = fmt(dict.seo[direction(s.changePct)], { name: stockName(s, locale), ticker: s.ticker });
  return pageMeta({ path: `/stock/${s.ticker}`, title, description: `${fmtDay(s.today.time, LOCALE_META[locale].intl)}: ${s.easy}` });
}

const direction = (pct: number) => (pct > 0 ? "up" : pct < 0 ? "down" : "flat");

// The whole page is built ahead of time, so its text is in the first HTML: phones show it before
// any script runs, and search engines and AI assistants can read it. Don't wrap it in <Suspense>:
// React then sends the text hidden and needs a script to show it.
export const ensureStatic = "navigation";

export default async function StockPage({ params }: PageProps<"/[lang]/stock/[ticker]">) {
  const { ticker } = await params;
  return SHOW_PRICES ? <StockContent ticker={ticker} /> : <StockNewsPage ticker={ticker} />;
}

async function StockContent({ ticker }: { ticker: string }) {
  const { locale, dict } = await getI18n();
  const s = await getStock(ticker, dict);
  // Newly listed companies have no price history yet, but they do have news and filings.
  if (!s) return <StockNewsPage ticker={ticker} />;
  const intl = LOCALE_META[locale].intl;
  const { today } = s;
  const name = stockName(s, locale);
  const evidence = Object.fromEntries(
    s.events.map((e) => [
      e.time,
      <Evidence key={e.time} kind={e.kind} checks={e.checks} headline={e.headline} source={e.headlineSource} basis={e.basis} correction={s.corrections.get(e.time)} ticker={s.ticker} time={e.time} dict={dict} intl={intl} locale={locale} />,
    ]),
  );

  return (
    <div className="mx-auto w-full max-w-wide space-y-5 px-4 pb-16 pt-3 sm:space-y-7 sm:px-8 sm:pt-8 xl:px-10">
      <MarkToday />
      <StockJsonLd ticker={s.ticker} name={name} title={fmt(dict.seo[`${direction(s.changePct)}On`], { name, date: fmtDay(today.time, intl) })} day={today.basis === "none" ? undefined : today.time} />
      <StockTopBar locale={locale} dict={dict} />

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 sm:gap-6">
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
      <section id={`why-${today.time}`} className="scroll-mt-28 space-y-3 rounded-3xl border border-border bg-panel p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="w-full text-sm font-bold text-faint">
            {fmt(dict.seo[`${direction(s.changePct)}On`], { name, date: fmtDay(today.time, intl) })}
          </h2>
          <KindBadge kind={s.kind} text={dict.diag.kinds[s.kind]} size="md" />
          {today.basis && <BasisBadge basis={today.basis} label={dict.trust.basis[today.basis].label} />}
        </div>
        <p className="text-xl font-bold leading-snug sm:text-2xl">{today.basis === "none" ? dict.stock.unknownTitle : s.easy}</p>
        {today.basis === "none" && <p className="text-[15px]">{dict.stock.unknownBody}</p>}
        {today.basis && today.basis !== "none" && <p className="text-[15px] leading-relaxed easy:hidden">{s.advanced}</p>}
        <p className="text-[15px] font-medium">
          {fmt(dict.diag.scope[today.scope], {
            pct: fmtSignedPct(today.changePct, intl),
            market: fmtSignedPct(today.checks.find((c) => c.key === "market")?.value as number, intl),
          })}
        </p>
        <p className="text-[15px] text-muted">
          {today.basis === "none" && `${dict.stock.numbersOnly} `}
          <Swap easy={dict.diag.kinds[s.kind].easyExplain} adv={dict.diag.kinds[s.kind].explain} />
        </p>
        <Evidence kind={today.kind} checks={today.checks} headline={today.headline} source={today.headlineSource} basis={today.basis} correction={s.corrections.get(today.time)} ticker={s.ticker} time={today.time} dict={dict} intl={intl} locale={locale} />
        <p className="text-xs text-faint">{dict.common.notAdvice}</p>
      </section>

      {/* Chart + every big-move day */}
      <StockView
        candles={s.candles}
        events={s.events}
        today={today.time}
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
          noOlder: dict.stock.noOlder,
          kinds: dict.diag.kinds,
          basis: Object.fromEntries(Object.entries(dict.trust.basis).map(([k, v]) => [k, v.label])) as Record<Basis, string>,
        }}
      />

      {/* Long-term view */}
      <h2 className="pt-2 text-xl font-black tracking-tight sm:text-2xl">{dict.stock.longTerm}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {s.valueCheck ? <ValueCard v={s.valueCheck} dict={dict} intl={intl} /> : <NotReady dict={dict} />}
        <HealthCard h={s.health} noHealth={s.noHealth} dict={dict} intl={intl} />
      </div>

      <PeerCard ticker={s.ticker} locale={locale} dict={dict} />

      <FilingsCard filings={s.filings} dict={dict} intl={intl} />

      <Checkup checks={today.checks} dict={dict} intl={intl} />
    </div>
  );
}
