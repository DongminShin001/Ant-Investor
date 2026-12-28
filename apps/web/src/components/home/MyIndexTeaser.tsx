"use client";

import { ArrowRight, PieChart } from "lucide-react";
import Link from "next/link";
import { basketSeries, normalize, pctReturn } from "@/lib/index-math";
import { fmtSignedPct } from "@/lib/format";
import { useMyIndex } from "@/lib/my-index";
import type { IndexData } from "@/content/stocks";
import { Change } from "../Change";

export interface IndexTeaserLabels {
  ctaTitle: string;
  ctaBody: string;
  ctaButton: string;
  title: string;
  vsMarket: string;
  open: string;
}

/** Home card: invites you to build "My index", or shows how yours is doing. */
export function MyIndexTeaser({ data, locale, intl, labels }: { data: IndexData; locale: string; intl: string; labels: IndexTeaserLabels }) {
  const tickers = useMyIndex();
  const picked = data.stocks.filter((s) => tickers.includes(s.ticker));

  if (picked.length === 0) {
    return (
      <Link
        href={`/${locale}/my`}
        className="group flex items-center gap-4 rounded-3xl border border-border bg-cream p-5 transition hover:border-foreground sm:p-6"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-accent-bg">
          <PieChart className="h-6 w-6" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-black">{labels.ctaTitle}</span>
          <span className="mt-0.5 block text-sm text-muted max-sm:line-clamp-1">{labels.ctaBody}</span>
        </span>
        <span className="hidden min-h-11 shrink-0 items-center gap-1 rounded-full bg-ink px-5 text-sm font-bold text-on-ink sm:flex">
          {labels.ctaButton} <ArrowRight className="h-4 w-4" />
        </span>
      </Link>
    );
  }

  const start = data.days.length - 252;
  const mine = pctReturn(basketSeries(picked.map((s) => s.closes), start));
  const market = pctReturn(normalize(data.benchmark, start));
  return (
    <Link href={`/${locale}/my`} className="flex items-center gap-4 rounded-3xl border border-border bg-panel p-5 hover:border-foreground sm:p-6">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-accent-bg">
        <PieChart className="h-6 w-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{labels.title}</span>
        <span className="block truncate text-xs text-faint">{picked.map((s) => s.ticker).join(" · ")}</span>
      </span>
      <span className="text-right">
        <Change pct={mine} pill />
        <span className="mt-1 block text-xs text-faint">
          {labels.vsMarket} {fmtSignedPct(market, intl)}
        </span>
      </span>
    </Link>
  );
}
