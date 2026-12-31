import type { Metadata } from "next";
import { FundCompare } from "@/components/past/FundCompare";
import { compareLabels, PastCard } from "@/components/past/PastCard";
import { Card, Chip, Page, PageTitle, SectionTitle } from "@/components/ui";
import { eventDate, fundLines, PAST } from "@/content/past";
import { fmt, LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { fmtDay } from "@/lib/format";
import { pageMeta } from "@/lib/page-meta";
import { FUND_STARTS, lastDate } from "@/lib/past-markets";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/then-vs-now", title: dict.past.title, description: dict.past.description });
}

/** In the order they show on the page. */
const SECTIONS = ["funds", "wars", "oil", "hikes", "cuts", "presidents", "recessions"] as const;

/** Past events and today on the same chart. */
export default async function ThenVsNowPage() {
  const { locale, dict } = await getI18n();
  const intl = LOCALE_META[locale].intl;
  const t = dict.past;
  const words = t.topics.funds;
  return (
    <Page>
      <PageTitle title={t.title} intro={t.intro} />
      <p className="max-w-3xl text-sm text-muted">{t.caution}</p>
      <nav aria-label={t.jump} className="flex flex-wrap gap-2">
        {SECTIONS.map((key) => (
          <a key={key} href={`#${key}`} className="inline-flex min-h-11 items-center rounded-full border border-border bg-panel px-4 text-sm font-medium hover:border-foreground">
            {t.topics[key].title}
          </a>
        ))}
      </nav>
      <Card id="funds" className="scroll-mt-28 space-y-4 p-5 sm:p-8">
        <SectionTitle title={words.title} sub={words.sub} />
        <p className="flex flex-wrap items-center gap-2 text-xs text-faint">
          <Chip tone="soft">{t.real}</Chip>
          {fmt(t.asOf, { date: fmtDay(lastDate(PAST.funds.SPY), intl) })}
        </p>
        <FundCompare
          starts={FUND_STARTS.map((key) => ({ key, name: t.events[key], lines: fundLines(eventDate(key), dict) }))}
          labels={compareLabels(dict, `${words.title}. ${words.sub}`)}
          startFrom={t.startFrom}
          intl={intl}
        />
      </Card>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <PastCard topic="wars" locale={locale} dict={dict} />
        <PastCard topic="wars" of="oil" locale={locale} dict={dict} />
        <PastCard topic="hikes" locale={locale} dict={dict} />
        <PastCard topic="cuts" locale={locale} dict={dict} />
        <PastCard topic="presidents" locale={locale} dict={dict} />
        <PastCard topic="recessions" locale={locale} dict={dict} />
      </div>
      <section className="max-w-3xl space-y-2 text-xs leading-relaxed text-faint">
        <h2 className="text-sm font-bold text-muted">{t.notes.title}</h2>
        <p>{t.notes.market}</p>
        <p>{t.notes.oil}</p>
        <p>{t.notes.funds}</p>
        <p>{t.notes.facts}</p>
        <p>
          {t.notes.start} {fmt(t.notes.fetched, { date: fmtDay(PAST.retrieved, intl) })}
        </p>
        <p>{dict.common.notAdvice}</p>
      </section>
    </Page>
  );
}
