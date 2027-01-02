import { ArrowRight, ChevronRight, Cloud, CloudLightning, CloudRain, CloudSun, ListChecks, Sun, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { getContent, getPiece } from "@/content";
import { IS_SAMPLE } from "@/content/mode";
import { getNewsCards, type NewsCard } from "@/content/news";
import { fmt, LOCALE_META, type Locale } from "@/i18n/config";
import { getI18n, type Dictionary } from "@/i18n/dictionaries";
import { fmtDay, fmtMarketDay } from "@/lib/format";
import { moodStep } from "@/lib/mood";
import { topicInNews } from "@/lib/past-markets";
import { NotReady } from "../ContentStatus";
import { HomeTitle } from "../home/HomeTitle";
import { MoodMeter } from "../MoodMeter";
import { MoreList } from "../MoreList";
import { PastCard } from "../past/PastCard";
import { WhyCard } from "../play/WhyCard";
import { CalendarPanel, NumberRow, TodaysWord } from "../SidePanels";
import { Card, Chip, MoreLink, SectionTitle, StepNum, Swap } from "../ui";
import { UpdatedAgo } from "../UpdatedAgo";
import { HeadlineList } from "./HeadlineList";

const STORIES = 3;
const PHONE_ROWS = 4;
const DESKTOP_ROWS = 10;

/** "Has this happened before?": the past comparison that fits the day's headlines, if one does. */
function BeforeLink({ titles, locale, dict }: { titles: string[]; locale: string; dict: Dictionary }) {
  const past = topicInNews(titles);
  if (!past) return null;
  return (
    <Link href={`/${locale}/then-vs-now#${past}`} className="flex min-h-11 flex-wrap items-center gap-x-2 rounded-2xl bg-soft px-4 py-2.5 text-sm text-on-soft">
      <span className="font-bold">{dict.past.before}</span>
      <span className="inline-flex items-center gap-1">
        {dict.past.topics[past].title} <ArrowRight className="h-4 w-4" aria-hidden />
      </span>
    </Link>
  );
}

/** What the news said about the US economy, and the headlines it came from. */
export async function EconomyNews({ dict, locale, intl }: { dict: Dictionary; locale: string; intl: string }) {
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
  return (
    <Card className="space-y-3 p-5 sm:space-y-4 sm:p-10">
      <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
        <h2 className="text-sm font-bold text-accent">
          {t.marketTitle} · {date}
        </h2>
        <UpdatedAgo iso={headlines.updatedAt} intl={intl} prefix={t.checked} staleLabel={IS_SAMPLE ? undefined : dict.common.stale} />
      </div>
      {news?.date === day && <p className="text-lg font-bold leading-snug sm:text-2xl sm:leading-relaxed">{news.text}</p>}
      {items.length === 0 ? <p className="text-muted">{fmt(t.marketNone, { date })}</p> : <HeadlineList items={items} intl={intl} dict={dict} />}
      <BeforeLink titles={items.map((i) => i.title)} locale={locale} dict={dict} />
    </Card>
  );
}

/** Column widths of the company table; the header line and the rows share them. */
const COLUMNS = "@lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]";

export function StockRow({ card: c, locale, intl, dict }: { card: NewsCard; locale: string; intl: string; dict: Dictionary }) {
  return (
    <Link href={`/${locale}/stock/${c.ticker}`} className="@container group flex items-center gap-4 py-4">
      <span className={`min-w-0 flex-1 space-y-1.5 @lg:grid @lg:items-center @lg:gap-4 @lg:space-y-0 ${COLUMNS}`}>
        <span className="flex min-w-0 items-baseline gap-2 @lg:flex-col @lg:gap-0">
          <span className="max-w-full truncate text-[17px] font-bold">{c.name}</span>
          <span className="num text-sm text-faint">{c.ticker}</span>
        </span>
        <span className="block space-y-1.5">
          <span className="block text-[15px] leading-snug @lg:text-base">{c.text ? <Swap easy={c.text.easy} adv={c.text.advanced} /> : c.headline?.title}</span>
          <span className="flex flex-wrap items-center gap-x-2 text-xs text-faint">
            {c.text ? <Chip tone={c.text.basis === "news" ? "soft" : "neutral"}>{dict.news.basis[c.text.basis]}</Chip> : <span>{c.headline?.source}</span>}
            {c.day && <span>{fmtDay(c.day, intl)}</span>}
          </span>
        </span>
      </span>
      <ChevronRight className="hidden h-4 w-4 shrink-0 text-faint group-hover:text-foreground md:block" aria-hidden />
    </Link>
  );
}

/** From very nervous to very calm. These are about the mood; a stock's or the market's price weather is WEATHER_ICON. */
const MOOD_ICON: { icon: LucideIcon; tone: string }[] = [
  { icon: CloudLightning, tone: "text-faint" },
  { icon: CloudRain, tone: "text-faint" },
  { icon: Cloud, tone: "text-ghost" },
  { icon: CloudSun, tone: "text-accent-bg" },
  { icon: Sun, tone: "text-accent-bg" },
];

/** Top of the page without prices: the market's mood in one big word, the day's news, and the meter behind the word. */
async function MoodHero({ locale, intl, dict }: { locale: string; intl: string; dict: Dictionary }) {
  const [mood, headlines, news] = await Promise.all([getContent("mood"), getPiece("marketHeadlines"), getContent("marketNews")]);
  const step = mood && moodStep(mood.score);
  const Icon = step !== null ? MOOD_ICON[step].icon : null;
  const day = headlines?.value.day;
  const t = dict.news;
  return (
    <Card className="flex flex-wrap">
      <div className="flex min-w-0 flex-[3_1_520px] flex-col justify-center gap-4 p-5 sm:gap-6 sm:p-10">
        {mood && step !== null && Icon && (
          <>
            <h2 className="text-sm font-bold text-accent">{fmt(t.moodOf, { date: fmtDay(mood.date, intl) })}</h2>
            <p className="flex items-center gap-4 text-5xl font-black leading-none tracking-tighter sm:gap-6 sm:text-[88px]">
              <Icon className={`h-16 w-16 shrink-0 sm:h-28 sm:w-28 ${MOOD_ICON[step].tone}`} strokeWidth={1.75} aria-hidden />
              {dict.mood.steps[step]}
            </p>
          </>
        )}
        <div className="space-y-2">
          {day && (
            <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
              <h2 className="text-sm font-bold text-accent">
                {t.marketTitle} · {fmtDay(day, intl)}
              </h2>
              <UpdatedAgo iso={headlines.updatedAt} intl={intl} prefix={t.checked} staleLabel={IS_SAMPLE ? undefined : dict.common.stale} />
            </div>
          )}
          {!headlines && <NotReady dict={dict} />}
          {news && news.date === day && <p className="text-lg font-medium leading-relaxed sm:text-[22px]">{news.text}</p>}
          {day && headlines.value.items.length === 0 && <p className="text-muted">{fmt(t.marketNone, { date: fmtDay(day, intl) })}</p>}
          {headlines && <BeforeLink titles={headlines.value.items.map((i) => i.title)} locale={locale} dict={dict} />}
          <MoreLink href={`/${locale}/stock-market-today`}>{dict.market.more}</MoreLink>
        </div>
      </div>
      <div className="flex min-w-0 flex-[2_1_320px] flex-col gap-3 border-t border-border p-5 sm:gap-5 sm:p-10 md:border-l md:border-t-0">
        <h2 className="text-base font-bold">{dict.mood.title}</h2>
        {mood ? <MoodMeter mood={mood} intl={intl} dict={dict} noWord /> : <NotReady dict={dict} />}
      </div>
    </Card>
  );
}

/** The day's economy headlines as numbered cards, each linking to its article. */
async function StoryCards({ intl, dict }: { intl: string; dict: Dictionary }) {
  const items = (await getContent("marketHeadlines"))?.items.slice(0, STORIES) ?? [];
  if (items.length === 0) return null;
  return (
    <section className="space-y-2 sm:space-y-4">
      <SectionTitle title={dict.news.storiesTitle} />
      <ol className="grid max-sm:divide-y max-sm:divide-border max-sm:rounded-3xl max-sm:border max-sm:border-border max-sm:bg-panel max-sm:px-5 sm:grid-flow-col sm:auto-cols-fr sm:gap-3">
        {items.map((h, i) => (
          <li key={h.url + h.title}>
            <a
              href={h.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full items-baseline gap-3 py-3.5 sm:flex-col sm:rounded-2xl sm:border sm:border-border sm:bg-panel sm:p-6 sm:hover:border-foreground"
            >
              <StepNum n={i + 1} />
              <span className="space-y-1.5">
                <span className="block text-[15px] font-medium leading-snug sm:text-base sm:leading-relaxed">{h.title}</span>
                <span className="block text-xs text-faint">
                  {h.source} · {fmtMarketDay(h.publishedAt, intl)}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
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

/** The comparison that fits the day's news, or wars: one is going on now. */
async function NewsPastCard({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const headlines = await getContent("marketHeadlines");
  const topic = topicInNews(headlines?.items.map((i) => i.title) ?? []) ?? "wars";
  return (
    <PastCard
      topic={topic === "oil" ? "wars" : topic}
      of={topic === "oil" ? "oil" : "market"}
      compact
      locale={locale}
      dict={dict}
      action={<MoreLink href={`/${locale}/then-vs-now`}>{dict.past.more}</MoreLink>}
    />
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
    <div className="mx-auto w-full max-w-wide space-y-6 px-4 pb-16 pt-5 sm:space-y-8 sm:px-8 sm:pt-12 xl:px-10">
      <HomeTitle dict={dict} />
      <MoodHero locale={locale} intl={intl} dict={dict} />
      <NumberRow dict={dict} locale={locale} />

      <div className="flex flex-wrap items-start gap-6 sm:gap-8">
        <div className="min-w-0 flex-[999_1_600px] space-y-6 sm:space-y-8">
          <StoryCards intl={intl} dict={dict} />
          <NewsPastCard locale={locale} dict={dict} />
          <Card className="space-y-4 p-5 sm:p-8">
            <SectionTitle title={t.stocksTitle} sub={t.stocksSub} />
            {cards.length === 0 && <NotReady dict={dict} />}
            {inNews.length > 0 && (
              <div className="@container border-b border-border pb-3 text-sm text-faint max-md:hidden">
                <div className={`mr-8 hidden gap-4 @lg:grid ${COLUMNS}`}>
                  <span>{t.cols.company}</span>
                  <span>{t.cols.what}</span>
                </div>
              </div>
            )}
            <MoreList
              phone={PHONE_ROWS}
              desktop={DESKTOP_ROWS}
              labels={{ all: fmt(dict.common.showAll, { n: inNews.length }), less: dict.common.less }}
              items={inNews.map((c) => ({ key: c.ticker, node: <StockRow card={c} locale={locale} intl={intl} dict={dict} /> }))}
            />
            {quiet.length > 0 && <QuietStocks cards={quiet} locale={locale} title={t.quiet} />}
            {unread.length > 0 && <QuietStocks cards={unread} locale={locale} title={dict.common.notReady} />}
            <p className="text-xs text-faint">{t.notAdvice}</p>
          </Card>
          <WhyCard compact locale={locale} t={dict.play.why} start={dict.play.start} />
        </div>

        <aside className="min-w-0 flex-[1_1_320px] space-y-3 xl:flex-[1_1_380px] md:space-y-4" aria-label={dict.home.dashboardTitle}>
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
          <CalendarPanel dict={dict} intl={intl} locale={locale} />
          <TodaysWord dict={dict} locale={locale} />
        </aside>
      </div>
    </div>
  );
}
