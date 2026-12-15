import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Change } from "@/components/Change";
import { StockView } from "@/components/StockView";
import { UpdatedAgo } from "@/components/UpdatedAgo";
import { getSampleDetail, SAMPLE_TICKERS } from "@/lib/sample-data";

export function generateStaticParams() {
  return SAMPLE_TICKERS.map((ticker) => ({ ticker }));
}

export async function generateMetadata({ params }: PageProps<"/stock/[ticker]">): Promise<Metadata> {
  const { ticker } = await params;
  const d = getSampleDetail(ticker);
  return d ? { title: `${d.summary.ticker}: why it moved` } : {};
}

export default function StockPage({ params }: PageProps<"/stock/[ticker]">) {
  // Params are read inside Suspense so the page shell can show instantly.
  return (
    <Suspense fallback={<div className="mx-auto h-[80vh] w-full max-w-7xl animate-pulse px-4 py-6" />}>
      {params.then(({ ticker }) => (
        <StockContent ticker={ticker} />
      ))}
    </Suspense>
  );
}

function StockContent({ ticker }: { ticker: string }) {
  const detail = getSampleDetail(ticker);
  if (!detail) notFound();
  const { summary: s, sector, candles, events } = detail;

  const closes = candles.map((c) => c.close);
  const year = candles.slice(-252);
  const yearChange = (year[year.length - 1].close / year[0].close - 1) * 100;
  const stats = [
    { label: "1Y change", value: <Change pct={yearChange} /> },
    { label: "1Y high", value: `$${Math.max(...year.map((c) => c.high)).toFixed(2)}` },
    { label: "1Y low", value: `$${Math.min(...year.map((c) => c.low)).toFixed(2)}` },
    { label: "3Y high", value: `$${Math.max(...closes).toFixed(2)}` },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6">
      <Link href="/" className="text-xs text-muted hover:text-foreground">
        ← All movers
      </Link>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight">{s.ticker}</h1>
            <span className="rounded bg-panel-2 px-2 py-0.5 text-xs text-muted">{sector}</span>
          </div>
          <p className="text-sm text-muted">{s.name}</p>
        </div>
        <div className="text-right">
          <div className="num text-3xl font-bold">${s.price.toFixed(2)}</div>
          <div className="flex items-center justify-end gap-3">
            <Change pct={s.changePct} pill />
            <UpdatedAgo iso={s.updatedAt} prefix="Delayed ·" />
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-panel p-4">
        <span className="text-xs font-semibold uppercase tracking-wider text-accent">Today in one sentence</span>
        <p className="mt-1 text-lg font-medium">{s.easySummary}</p>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((st) => (
          <div key={st.label} className="rounded-xl border border-border bg-panel px-4 py-3">
            <dt className="text-xs text-faint">{st.label}</dt>
            <dd className="num mt-1 font-semibold">{st.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6">
        <StockView candles={candles} events={events} />
      </div>
    </div>
  );
}
