import { ArrowRight, ChevronRight, ListChecks } from "lucide-react";
import Link from "next/link";
import { getContent, getPiece } from "@/content";
import { IS_SAMPLE } from "@/content/mode";
import { getNewsCards, type NewsCard } from "@/content/news";
import { fmt, LOCALE_META } from "@/i18n/config";
import { getI18n, type Dictionary } from "@/i18n/dictionaries";
import { fmtDay } from "@/lib/format";
import { topicInNews } from "@/lib/past-markets";
import { BasisBadge } from "../Badges";
import { NotReady } from "../ContentStatus";
import { HomeTitle } from "../home/HomeTitle";
import { MoreList } from "../MoreList";
import { PastCard } from "../past/PastCard";
import { WhyCard } from "../play/WhyCard";
import { CalendarPanel, MacroPanel, MoodPanel, TodaysWord } from "../SidePanels";
import { Card, MoreLink, SectionTitle, Swap } from "../ui";
import { UpdatedAgo } from "../UpdatedAgo";
import { HeadlineList } from "./HeadlineList";

const MARKET_HEADLINES = 4;
const PHONE_ROWS = 4;

/** What the news said about the US economy, and the headlines it came from. */
export async function EconomyNews({ dict, locale, intl, max, more }: { dict: Dictionary; locale: string; intl: string; max?: number; more?: React.ReactNode }) {
  const t = dict.news;
  const [headlines, news] = await Promise.all([getPiece("marketHeadlines"), getContent("marketNews")]);
  if (!headlines)
    return (
      <Card className="p-6 sm:p-10">
        <NotReady dict={dict} />
      </Card>
    );
  const { day, items } = headlines.value;
  const date = fmtDay(day, intl);
  const past = topicInNews(items.map((i) => i.title));
  return (
    <Card className="space-y-3 p-5 sm:space-y-4 sm:p-10">
      <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
        <h2 className="text-sm font-bold text-accent">
          {t.marketTitle} · {date}
        </h2>
        <UpdatedAgo iso={headlines.updatedAt} intl={intl} prefix={t.checked} staleLabel={IS_SAMPLE ? undefined : dict.common.stale} />
      </div>
      {news?.date === day && <p className="text-lg font-bold leading-snug sm:text-2xl sm:leading-relaxed">{news.text}</p>}
      {items.length === 0 ? <p className="text-muted">{fmt(t.marketNone, { date })}</p> : <HeadlineList items={items.slice(0, max)} intl={intl} dict={dict} />}
      {past && (
        <Link href={`/${locale}/then-vs-now#${past}`} className="flex min-h-11 flex-wrap items-center gap-x-2 rounded-2xl bg-soft px-4 py-2.5 text-sm text-on-soft">
          <span className="font-bold">{dict.past.before}</span>
          <span className="inline-flex items-center gap-1">
            {dict.past.topics[past].title} <ArrowRight className="h-4 w-4" aria-hidden />
          </span>
        </Link>
      )}
      {more}
    </Card>
  );
}

export function StockRow({ card: c, locale, intl, dict }: { card: NewsCard; locale: string; intl: string; dict: Dictionary }) {
  return (
      <Link href={`/${locale}/stock/${c.ticker}`} className="group flex items-center gap-4 py-4">
        <span className="min-w-0 flex-1 space-y-1.5 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,3fr)] md:gap-4 md:space-y-0">
          <span className="flex min-w-0 items-baseline gap-2 md:flex-col md:gap-0">
            <span className="truncate text-[17px] font-bold">{c.name}</span>
            <span className="num text-sm text-faint">{c.ticker}</span>
          </span>
          <span className="block space-y-1.5">
            <span className="block text-[15px] leading-snug">{c.text ? <Swap easy={c.text.easy} adv={c.text.advanced} /> : c.headline?.title}</span>
            <span className="flex flex-wrap items-center gap-x-2 text-xs text-faint">
              {c.text ? <BasisBadge basis={c.text.basis} label={dict.news.basis[c.text.basis]} /> : <span>{c.headline?.source}</span>}
              {c.day && <span>{fmtDay(c.day, intl)}</span>}
            </span>
          </span>
        </span>
        <ChevronRight className="hidden h-4 w-4 shrink-0 text-faint group-hover:text-foreground md:block" aria-hidden />
      </Link>
  );
}

/** Companies without a clear story today, kept short so they don't bury the ones with news. */
function QuietStocks({ cards, locale, title }: { cards: NewsCard[]; locale: string; title: string }) {
  return (
    <div className="space-y-2.5">
      <h3 className="text-sm font-bold text-muted">{title}</h3>
      <ul className="flex flex-wrap gap-2">
        {cards.map((c) => (
          <li key={c.ticker}>
            <Link href={`/${locale}/stock/${c.ticker}`} className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-medium hover:border-foreground">
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The home page of a site without prices: news, the economy, the daily question and lessons. */
export async function NewsHome() {
  const { locale, dict } = await getI18n();
  const intl = LOCALE_META[locale].intl;
  const t = dict.news;
  const cards = await getNewsCards(locale);
  const inNews = cards.filter((c) => c.text || c.headline);
  const quiet = cards.filter((c) => c.day && !c.text && !c.headline);
  const unread = cards.filter((c) => !c.day);
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-16 pt-5 sm:space-y-8 sm:px-8 sm:pt-12">
      <HomeTitle dict={dict} />
      <EconomyNews dict={dict} locale={locale} intl={intl} max={MARKET_HEADLINES} more={<MoreLink href={`/${locale}/stock-market-today`}>{dict.market.more}</MoreLink>} />

      <div className="flex flex-wrap items-start gap-6 sm:gap-8">
        <div className="min-w-0 flex-[999_1_600px] space-y-6 sm:space-y-8">
          <PastCard topic="wars" compact locale={locale} dict={dict} action={<MoreLink href={`/${locale}/then-vs-now`}>{dict.past.more}</MoreLink>} />
          <Card className="space-y-4 p-5 sm:p-8">
            <SectionTitle title={t.stocksTitle} sub={t.stocksSub} />
            {cards.length === 0 && <NotReady dict={dict} />}
            <MoreList
              phone={PHONE_ROWS}
              labels={{ all: fmt(dict.common.showAll, { n: inNews.length }), less: dict.common.less }}
              items={inNews.map((c) => ({ key: c.ticker, node: <StockRow card={c} locale={locale} intl={intl} dict={dict} /> }))}
            />
            {quiet.length > 0 && <QuietStocks cards={quiet} locale={locale} title={t.quiet} />}
            {unread.length > 0 && <QuietStocks cards={unread} locale={locale} title={dict.common.notReady} />}
            <p className="text-xs text-faint">{t.notAdvice}</p>
          </Card>
          <WhyCard compact locale={locale} t={dict.play.why} start={dict.play.start} />
        </div>

        <aside className="min-w-0 flex-[1_1_320px] space-y-3 md:space-y-4" aria-label={dict.home.dashboardTitle}>
          <Link href={`/${locale}/my`} className="flex items-start gap-4 rounded-3xl border border-border bg-cream p-5 hover:border-foreground">
            <ListChecks className="h-7 w-7 shrink-0" aria-hidden />
            <span className="space-y-1.5">
              <span className="block text-lg font-black">{t.my.ctaTitle}</span>
              <span className="block text-sm text-muted">{t.my.ctaBody}</span>
              <span className="inline-flex items-center gap-1 text-sm font-bold">
                {t.my.ctaButton} <ArrowRight className="h-4 w-4" aria-hidden />
              </span>
            </span>
          </Link>
          <MoodPanel dict={dict} intl={intl} />
          <CalendarPanel dict={dict} intl={intl} locale={locale} />
          <MacroPanel dict={dict} locale={locale} />
          <TodaysWord dict={dict} locale={locale} />
        </aside>
      </div>
    </div>
  );
}
