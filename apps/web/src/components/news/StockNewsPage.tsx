import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IS_SAMPLE } from "@/content/mode";
import { getStockNews } from "@/content/news";
import { fmt, LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { fmtDay } from "@/lib/format";
import { pageAlternates } from "@/lib/site";
import { MarkToday } from "../account/CloudSync";
import { BasisBadge } from "../Badges";
import { NotReady } from "../ContentStatus";
import { AddToIndexButton } from "../stock/AddToIndexButton";
import { FilingsCard } from "../stock/FilingsCard";
import { ReportButton } from "../stock/ReportButton";
import { Card, SectionTitle } from "../ui";
import { UpdatedAgo } from "../UpdatedAgo";
import { HeadlineList } from "./HeadlineList";
import { NewsText } from "./NewsText";

const EARLIER_SHOWN = 10;

export async function stockNewsMetadata(ticker: string): Promise<Metadata> {
  const { locale, dict } = await getI18n();
  const s = await getStockNews(ticker, locale);
  if (!s) return {};
  return {
    title: fmt(dict.news.seoTitle, { name: s.name, ticker: s.ticker }),
    description: s.today ? `${fmtDay(s.today.time, LOCALE_META[locale].intl)}: ${s.today.easy}` : dict.news.description,
    alternates: pageAlternates(`/stock/${s.ticker}`, locale),
  };
}

/** The stock page of a site without prices: news in plain words, headlines and filings. */
export async function StockNewsPage({ ticker }: { ticker: string }) {
  const { locale, dict } = await getI18n();
  const s = await getStockNews(ticker, locale);
  if (!s) notFound();
  const intl = LOCALE_META[locale].intl;
  const t = dict.news;
  const { today, headlines } = s;
  const correction = today && s.corrections.get(today.time);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-7 px-4 pb-16 pt-6 sm:px-8 sm:pt-8">
      <MarkToday />
      <Link href={`/${locale}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="h-4 w-4" aria-hidden /> {dict.nav.today}
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="num rounded-md bg-ink px-2.5 py-1 text-[15px] font-bold text-on-ink">{s.ticker}</span>
            <span className="text-[15px] text-faint">{dict.sectors[s.sector]}</span>
          </div>
          <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-[40px]">{fmt(t.stockTitle, { name: s.name })}</h1>
        </div>
        <AddToIndexButton ticker={s.ticker} labels={t.my} />
      </div>

      <Card className="space-y-5 p-6 sm:p-8">
        {today && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-accent">{fmtDay(today.time, intl)}</span>
              <BasisBadge basis={today.basis} label={t.basis[today.basis]} />
            </div>
            <NewsText
              easy={today.easy}
              advanced={today.advanced}
              labels={{ easy: dict.common.easy, advanced: dict.common.advanced, viewMode: dict.common.viewMode }}
            />
            {correction && (
              <p className="rounded-lg bg-soft p-3 text-sm text-on-soft">
                <b>{fmt(dict.trust.corrected, { date: fmtDay(correction.correctedAt, intl) })}</b> · {dict.trust.before}: <s>{correction.said}</s>
              </p>
            )}
          </>
        )}
        {headlines ? (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-muted">{fmt(t.headlinesFor, { date: fmtDay(headlines.day, intl) })}</h2>
              {s.checkedAt && <UpdatedAgo iso={s.checkedAt} intl={intl} prefix={t.checked} staleLabel={IS_SAMPLE ? undefined : dict.common.stale} />}
            </div>
            {!today && headlines.items.length > 0 && <p className="text-sm text-muted">{t.pending}</p>}
            {headlines.items.length > 0 ? <HeadlineList items={headlines.items} intl={intl} /> : <p className="text-[15px] text-muted">{t.noHeadlines}</p>}
          </div>
        ) : (
          !today && <NotReady dict={dict} />
        )}
        {today && <p className="text-xs leading-relaxed text-faint">{t.howMade}</p>}
        <p className="text-xs text-faint">{t.notAdvice}</p>
        {today && <ReportButton ticker={s.ticker} day={today.time} locale={locale} labels={dict.trust.report} open={!IS_SAMPLE} />}
      </Card>

      <FilingsCard filings={s.filings} dict={dict} intl={intl} />

      {s.earlier.length > 0 && (
        <Card className="space-y-4 p-6 sm:p-8">
          <SectionTitle title={t.earlier} />
          <ul className="divide-y divide-border">
            {s.earlier.slice(0, EARLIER_SHOWN).map((n) => (
              <li key={n.time} className="space-y-1 py-4">
                <p className="text-[15px] font-medium leading-snug">{n.easy}</p>
                <p className="text-xs text-faint">
                  {fmtDay(n.time, intl)}
                  {n.headlineSource && (
                    <>
                      {" · "}
                      <a href={n.headlineSource.url} className="underline hover:text-muted" target="_blank" rel="noopener noreferrer">
                        {n.headlineSource.name}
                      </a>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
