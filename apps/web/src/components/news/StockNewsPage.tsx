import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IS_SAMPLE } from "@/content/mode";
import { getStockNews, hasContent } from "@/content/news";
import { fmt, LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { fmtDay } from "@/lib/format";
import { pageMeta } from "@/lib/page-meta";
import { MarkToday } from "../account/CloudSync";
import { BasisBadge } from "../Badges";
import { NotReady } from "../ContentStatus";
import { AddToIndexButton } from "../stock/AddToIndexButton";
import { FilingsCard } from "../stock/FilingsCard";
import { HealthStats } from "../stock/HealthCard";
import { PeerCard } from "../stock/PeerCard";
import { StockJsonLd } from "../stock/StockJsonLd";
import { StockTopBar } from "../stock/StockTopBar";
import { ReportButton } from "../stock/ReportButton";
import { Card, SectionTitle, Swap } from "../ui";
import { UpdatedAgo } from "../UpdatedAgo";
import { HeadlineList } from "./HeadlineList";
import { NewsText } from "./NewsText";

const EARLIER_SHOWN = 10;

export async function stockNewsMetadata(ticker: string): Promise<Metadata> {
  const { locale, dict } = await getI18n();
  const s = await getStockNews(ticker, locale);
  if (!s) return {};
  return pageMeta({
    path: `/stock/${s.ticker}`,
    title: fmt(dict.news.seoTitle, { name: s.name, ticker: s.ticker }),
    description: s.today ? `${fmtDay(s.today.time, LOCALE_META[locale].intl)}: ${s.today.easy}` : fmt(dict.seo.stock, { name: s.name }),
    index: hasContent(s),
  });
}

/** The stock page of a site without prices: news in plain words, headlines, company health and filings. */
export async function StockNewsPage({ ticker }: { ticker: string }) {
  const { locale, dict } = await getI18n();
  const s = await getStockNews(ticker, locale);
  if (!s) notFound();
  const intl = LOCALE_META[locale].intl;
  const t = dict.news;
  const { today, headlines } = s;
  const left = Boolean(headlines?.items.length || s.earlier.length);
  const correction = today && s.corrections.get(today.time);

  return (
    <div className="mx-auto w-full max-w-wide space-y-5 px-4 pb-16 pt-3 sm:space-y-7 sm:px-8 sm:pt-8 xl:px-10">
      <MarkToday />
      <StockJsonLd ticker={s.ticker} name={s.name} title={fmt(t.stockTitle, { name: s.name })} day={today?.time} />
      <StockTopBar locale={locale} dict={dict} />

      <div className="flex flex-wrap items-end justify-between gap-4 sm:gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="num rounded-md bg-ink px-2.5 py-1 text-[15px] font-bold text-on-ink">{s.ticker}</span>
            <span className="text-[15px] text-faint">{dict.sectors[s.sector]}</span>
          </div>
          <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-[40px]">{fmt(t.stockTitle, { name: s.name })}</h1>
        </div>
        <AddToIndexButton ticker={s.ticker} labels={t.my} />
      </div>

      <Card className="flex flex-wrap">
        <div className="flex min-w-0 flex-[2_1_380px] flex-col justify-center gap-4 p-5 sm:gap-5 sm:p-10">
          {today ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-accent">{fmtDay(today.time, intl)}</span>
                <BasisBadge basis={today.basis} label={t.basis[today.basis]} />
              </div>
              <NewsText easy={today.easy} advanced={today.advanced} />
              {correction && (
                <p className="rounded-lg bg-soft p-3 text-sm text-on-soft">
                  <b>{fmt(dict.trust.corrected, { date: fmtDay(correction.correctedAt, intl) })}</b> · {dict.trust.before}: <s>{correction.said}</s>
                </p>
              )}
              <p className="text-xs leading-relaxed text-faint">{t.howMade}</p>
              <ReportButton ticker={s.ticker} day={today.time} locale={locale} labels={dict.trust.report} open={!IS_SAMPLE} />
            </>
          ) : headlines ? (
            <>
              <span className="text-sm font-bold text-accent">{fmtDay(headlines.day, intl)}</span>
              <p className="text-lg text-muted">{headlines.items.length > 0 ? t.pending : t.noHeadlines}</p>
            </>
          ) : (
            <NotReady dict={dict} />
          )}
        </div>
        <div className="min-w-0 flex-[3_1_480px] border-t border-border p-5 sm:p-10 xl:border-l xl:border-t-0">
          <HealthStats h={s.health} noHealth={s.noHealth} dict={dict} intl={intl} />
        </div>
      </Card>

      <PeerCard ticker={s.ticker} locale={locale} dict={dict} />

      <div className={left ? "space-y-5 sm:space-y-7 xl:grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-start xl:gap-8 xl:space-y-0" : ""}>
        {left && (
          <div className="space-y-5 sm:space-y-7">
            {headlines && headlines.items.length > 0 && (
              <Card className="space-y-2 p-5 sm:p-8">
                <SectionTitle
                  title={fmt(t.headlinesFor, { date: fmtDay(headlines.day, intl) })}
                  action={s.checkedAt && <UpdatedAgo iso={s.checkedAt} intl={intl} prefix={t.checked} staleLabel={IS_SAMPLE ? undefined : dict.common.stale} />}
                />
                <HeadlineList items={headlines.items} intl={intl} dict={dict} />
              </Card>
            )}
            {s.earlier.length > 0 && (
              <Card className="space-y-2 p-5 sm:p-8">
                <SectionTitle title={t.earlier} />
                <ol className="divide-y divide-border">
                  {s.earlier.slice(0, EARLIER_SHOWN).map((n) => (
                    <li key={n.time} className="space-y-1 py-4 sm:grid sm:grid-cols-[120px_minmax(0,1fr)] sm:gap-5 sm:space-y-0">
                      <span className="text-sm font-bold">{fmtDay(n.time, intl)}</span>
                      <div className="space-y-1">
                        <p className="text-[15px] leading-relaxed">
                          <Swap easy={n.easy} adv={n.advanced} />
                        </p>
                        {n.headlineSource && (
                          <a href={n.headlineSource.url} className="text-xs text-faint underline hover:text-muted" target="_blank" rel="noopener noreferrer">
                            {n.headlineSource.name}
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>
            )}
          </div>
        )}
        <FilingsCard filings={s.filings} dict={dict} intl={intl} />
      </div>
      <p className="text-xs text-faint">{t.notAdvice}</p>
    </div>
  );
}
