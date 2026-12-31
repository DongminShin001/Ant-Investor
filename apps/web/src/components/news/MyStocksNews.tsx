"use client";

import { X } from "lucide-react";
import Link from "next/link";
import type { NewsCard } from "@/content/news";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmtDay } from "@/lib/format";
import { toggleInIndex, useMyIndex } from "@/lib/my-index";
import { BasisBadge } from "../Badges";
import { TickerAvatar } from "../home/MoverList";
import { JournalNote, type JournalLabels } from "../journal/JournalNotes";
import { Swap } from "../ui";
import { StockPicker, type PickerLabels } from "../my-index/StockPicker";

export interface MyStocksNewsLabels {
  my: Dictionary["news"]["my"] & PickerLabels & { remove: string };
  none: string;
  notReady: string;
  basis: Dictionary["news"]["basis"];
  journal: JournalLabels;
}

/** "My stocks" on a site without prices: their news, and why you bought them. */
export function MyStocksNews({ cards, locale, intl, labels }: { cards: NewsCard[]; locale: string; intl: string; labels: MyStocksNewsLabels }) {
  const t = labels.my;
  const tickers = useMyIndex();
  const mine = cards.filter((c) => tickers.includes(c.ticker));
  // Companies whose news could not be read are not counted as quiet.
  const read = mine.filter((c) => c.day);
  const inNews = read.filter((c) => c.text || c.headline).length;
  const counts = [
    { key: "news", n: inNews, label: t.inNews, bar: "bg-accent-bg" },
    { key: "quiet", n: read.length - inNews, label: t.quiet, bar: "bg-ghost" },
  ];
  return (
    <div className={`space-y-4 ${mine.length > 0 ? "xl:grid xl:grid-cols-2 xl:items-start xl:gap-6 xl:space-y-0" : ""}`}>
      {read.length > 0 && (
        <section className="col-span-full flex flex-wrap rounded-3xl border border-border bg-panel">
          <p className="flex min-w-0 flex-[3_1_420px] items-center p-5 text-xl font-bold leading-snug sm:p-9 sm:text-[28px]">
            {inNews === 0 ? t.briefNone : read.length === 1 ? t.briefOne : fmt(t.brief, { n: inNews, total: read.length })}
          </p>
          <div className="min-w-0 flex-[2_1_300px] space-y-4 border-t border-border p-5 sm:p-9 md:border-l md:border-t-0">
            <div className="flex h-3.5 gap-1.5 overflow-hidden rounded-full" aria-hidden>
              {counts.map((c) => c.n > 0 && <span key={c.key} className={c.bar} style={{ flex: c.n }} />)}
            </div>
            <dl className="flex gap-8">
              {counts.map((c) => (
                <div key={c.key} className="flex flex-col-reverse">
                  <dt className="text-sm text-muted">{c.label}</dt>
                  <dd className="num text-3xl font-bold">{c.n}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}
      {mine.length > 0 && (
        <section className="space-y-4 rounded-3xl border border-border bg-panel p-5 sm:p-7">
          <h2 className="text-xl font-black sm:text-2xl">{t.listTitle}</h2>
          <ul className="divide-y divide-border">
            {mine.map((c) => (
              <li key={c.ticker} className="space-y-2.5 py-4">
                <div className="flex items-center gap-3">
                  <Link href={`/${locale}/stock/${c.ticker}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <TickerAvatar ticker={c.ticker} />
                    <span className="block font-bold">{c.name}</span>
                  </Link>
                  <button
                    onClick={() => toggleInIndex(tickers, c.ticker)}
                    aria-label={`${t.remove} ${c.ticker}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-faint hover:bg-panel-2 hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-2 pl-14">
                  {c.text || c.headline ? (
                    <>
                      <p className="text-[15px] leading-snug">{c.text ? <Swap easy={c.text.easy} adv={c.text.advanced} /> : c.headline?.title}</p>
                      <p className="flex flex-wrap items-center gap-x-2 text-xs text-faint">
                        {c.text ? <BasisBadge basis={c.text.basis} label={labels.basis[c.text.basis]} /> : <span>{c.headline?.source}</span>}
                        {c.day && <span>{fmtDay(c.day, intl)}</span>}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-faint">{c.day ? fmt(labels.none, { date: fmtDay(c.day, intl) }) : labels.notReady}</p>
                  )}
                  <JournalNote ticker={c.ticker} labels={labels.journal} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <StockPicker stocks={cards} labels={t} />
      <p className="px-1 text-xs text-faint">{t.saved}</p>
    </div>
  );
}
