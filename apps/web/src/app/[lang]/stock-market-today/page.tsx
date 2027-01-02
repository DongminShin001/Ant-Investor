import type { Metadata } from "next";
import { NotReady } from "@/components/ContentStatus";
import { IndexRow } from "@/components/home/MarketHero";
import { EconomyNews, StockRow } from "@/components/news/NewsHome";
import { CalendarPanel, MacroPanel } from "@/components/SidePanels";
import { Card, MoreLink, Page, PageTitle, SectionTitle, StepNum } from "@/components/ui";
import { getContent } from "@/content";
import { SHOW_PRICES } from "@/content/mode";
import { getNewsCards } from "@/content/news";
import { fmt, LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { fmtDay } from "@/lib/format";
import { pageMeta } from "@/lib/page-meta";

const STOCKS = 6;
const REASONS = ["fed", "cpi", "jobs", "companies", "shock"] as const;
/** Moves smaller than this count as flat, in percent. */
const FLAT = 0.1;

/**
 * The title says "up" or "down" only when we have the closing prices that prove it. Without them
 * it promises the news and nothing more.
 */
async function headline() {
  const { locale, dict } = await getI18n();
  const intl = LOCALE_META[locale].intl;
  const m = dict.market;
  const [indices, sentence] = await Promise.all([getContent("indices"), getContent("marketSentence")]);
  const pct = indices?.find((i) => i.key === "spy")?.changePct;
  if (pct === undefined || !sentence) return { title: m.noPrices, description: m.description };
  const title = Math.abs(pct) < FLAT ? m.flat : pct > 0 ? m.up : m.down;
  return { title, description: fmt(m.descriptionPrices, { date: fmtDay(sentence.date, intl) }) };
}

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta({ path: "/stock-market-today", ...(await headline()) });
}

/** One lasting address for "why is the stock market down today": the same page every day, with new content. */
export default async function MarketTodayPage() {
  const { locale, dict } = await getI18n();
  const intl = LOCALE_META[locale].intl;
  const m = dict.market;
  const [{ title }, sentence, headlines, cards] = await Promise.all([headline(), getContent("marketSentence"), getContent("marketHeadlines"), getNewsCards(locale)]);
  const day = SHOW_PRICES ? sentence?.date : headlines?.day;
  const inNews = cards.filter((c) => c.text || c.headline).slice(0, STOCKS);

  return (
    <Page>
      <PageTitle title={title} intro={day && fmt(m.latest, { date: fmtDay(day, intl) })} />

      <div className="space-y-8 xl:grid xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start xl:gap-6 xl:space-y-0">
        <div className="space-y-8 xl:space-y-6">
          {SHOW_PRICES && (
            <Card className="space-y-4 p-5 sm:p-8">
              {sentence ? <p className="text-xl font-bold leading-snug sm:text-2xl">{sentence.text}</p> : <NotReady dict={dict} />}
              <IndexRow locale={locale} intl={intl} dict={dict} />
            </Card>
          )}
          <EconomyNews dict={dict} locale={locale} intl={intl} />
          {!SHOW_PRICES && <p className="text-[15px] leading-relaxed text-muted">{m.honest}</p>}

          {inNews.length > 0 && (
            <Card className="space-y-4 p-5 sm:p-8">
              <SectionTitle title={dict.news.stocksTitle} action={<MoreLink href={`/${locale}`}>{dict.nav.today}</MoreLink>} />
              <ul className="divide-y divide-border">
                {inNews.map((c) => (
                  <li key={c.ticker}>
                    <StockRow card={c} locale={locale} intl={intl} dict={dict} />
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="space-y-5 p-5 sm:p-8">
            <SectionTitle title={m.whyTitle} sub={m.whySub} />
            <ol className="space-y-5">
              {REASONS.map((r, i) => (
                <li key={r} className="flex gap-4">
                  <StepNum n={i + 1} />
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold">{m.reasons[r].title}</h3>
                    <p className="text-[15px] leading-relaxed text-muted">{m.reasons[r].body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="text-[15px] leading-relaxed">{m.unknown}</p>
          </Card>
        </div>
        <aside className="space-y-3 md:space-y-4" aria-label={dict.home.dashboardTitle}>
          <CalendarPanel dict={dict} intl={intl} locale={locale} />
          <MacroPanel dict={dict} locale={locale} />
        </aside>
      </div>
      <p className="text-xs text-faint">{SHOW_PRICES ? dict.common.notAdvice : dict.news.notAdvice}</p>
    </Page>
  );
}
