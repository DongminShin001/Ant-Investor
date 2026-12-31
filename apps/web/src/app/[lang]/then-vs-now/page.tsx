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

/** Past events and today on the same chart. */
export default async function ThenVsNowPage() {
  const { locale, dict } = await getI18n();
  const intl = LOCALE_META[locale].intl;
  const t = dict.past;
  const words = t.topics.funds;
  const { funds } = PAST;
  return (
    <Page>
      <PageTitle title={t.title} intro={t.intro} />
      <p className="max-w-3xl text-sm text-muted">{t.caution}</p>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <PastCard topic="wars" locale={locale} dict={dict} />
        <PastCard topic="wars" of="oil" locale={locale} dict={dict} />
        <PastCard topic="hikes" locale={locale} dict={dict} />
        <PastCard topic="presidents" locale={locale} dict={dict} />
      </div>
      {funds && <Card className="space-y-4 p-5 sm:p-8">
        <SectionTitle title={words.title} sub={words.sub} />
        <p className="flex flex-wrap items-center gap-2 text-xs text-faint">
          <Chip tone="soft">{t.real}</Chip>
          {fmt(t.asOf, { date: fmtDay(lastDate(funds.SPY), intl) })}
        </p>
        <FundCompare
          starts={FUND_STARTS.map((key) => ({ key, name: t.events[key], lines: fundLines(funds, eventDate(key), dict) }))}
          labels={compareLabels(dict, `${words.title}. ${words.sub}`)}
          startFrom={t.startFrom}
          intl={intl}
        />
      </Card>}
      <section className="max-w-3xl space-y-2 text-xs leading-relaxed text-faint">
        <h2 className="text-sm font-bold text-muted">{t.notes.title}</h2>
        <p>{t.notes.market}</p>
        <p>{t.notes.oil}</p>
        {funds && <p>{t.notes.funds}</p>}
        <p>
          {t.notes.start} {fmt(t.notes.fetched, { date: fmtDay(PAST.retrieved, intl) })}
        </p>
        <p>{dict.common.notAdvice}</p>
      </section>
    </Page>
  );
}
