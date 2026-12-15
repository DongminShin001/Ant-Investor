import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { KindBadge, WeatherBadge } from "@/components/Badges";
import { Change } from "@/components/Change";
import { BigPictureCard } from "@/components/stock/BigPictureCard";
import { Checkup } from "@/components/stock/Checkup";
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
  return s ? { title: `${s.ticker} · ${dict.stock.whyTitle}` } : {};
}

export default function StockPage({ params }: PageProps<"/[lang]/stock/[ticker]">) {
  // Params are read inside Suspense so the page shell can show instantly.
  return (
    <Suspense fallback={<div className="mx-auto h-[80vh] w-full max-w-7xl animate-pulse px-4 py-6" />}>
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

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6">
      <Link href={`/${locale}`} className="text-xs text-muted hover:text-foreground">
        ← {dict.common.back}
      </Link>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">{s.ticker}</h1>
            <span className="rounded bg-panel-2 px-2 py-0.5 text-xs text-muted">{s.sector}</span>
            <WeatherBadge trend={s.trend} label={dict.weather[s.trend]} />
          </div>
          <p className="text-sm text-muted">{s.name}</p>
        </div>
        <div className="text-right">
          <div className="num text-3xl font-bold">{fmtUsd(s.price, intl)}</div>
          <div className="flex items-center justify-end gap-3">
            <Change pct={s.changePct} pill />
            <UpdatedAgo iso={s.updatedAt} intl={intl} prefix={dict.common.delayed} />
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-panel p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-accent">{dict.stock.today}</span>
          <KindBadge kind={s.kind} label={kinds[s.kind]} />
        </div>
        <p className="mt-2 text-lg font-medium">{s.easy}</p>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[320px_1fr]">
        <BigPictureCard big={s.big} price={s.price} dict={dict} intl={intl} />
        <Checkup kind={s.kind} checks={s.checks} dict={dict} intl={intl} />
      </div>

      <div className="mt-6">
        <StockView
          candles={s.candles}
          events={s.events}
          intl={intl}
          labels={{
            whyTitle: dict.stock.whyTitle,
            whyHint: dict.stock.whyHint,
            markersHint: dict.stock.markersHint,
            proLock: dict.stock.proLock,
            mode: { easy: dict.common.easy, advanced: dict.common.advanced, viewMode: dict.common.viewMode },
            kinds,
          }}
        />
      </div>
    </div>
  );
}
