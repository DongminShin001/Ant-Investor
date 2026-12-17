import type { Metadata } from "next";
import { BigPictureTabs } from "@/components/big-picture/BigPictureTabs";
import { MoreLink, Page, PageTitle } from "@/components/ui";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { SAMPLE_MONTHS, SAMPLE_WEEK, YEARLY_RETURNS } from "@/lib/market-sample";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.bigPicture.title };
}

/** "Mon Dec 7 – Fri Dec 11" style range in the reader's language. */
function weekRange(startIso: string, intl: string) {
  const start = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(start.getTime() + 4 * 86_400_000);
  const f = new Intl.DateTimeFormat(intl, { month: "short", day: "numeric", timeZone: "UTC" });
  return f.formatRange(start, end);
}

export default async function BigPicturePage() {
  const { locale, dict } = await getI18n();
  const intl = LOCALE_META[locale].intl;
  const b = dict.bigPicture;
  const s = dict.sample.bigPicture;
  const lastIdx = SAMPLE_WEEK.dayPct.length - 1;

  return (
    <Page>
      <PageTitle title={b.title} intro={b.intro}>
        <MoreLink href={`/${locale}/big-moves`}>{b.pastMoves}</MoreLink>
      </PageTitle>
      <BigPictureTabs
        intl={intl}
        data={{
          week: {
            title: `${b.thisWeek} · ${weekRange(SAMPLE_WEEK.start, intl)}`,
            days: SAMPLE_WEEK.dayPct.map((pct, i) => ({ name: b.dayNames[i], line: s.days[i], pct, today: i === lastIdx })),
          },
          lastWeek: {
            title: `${b.lastWeek} · ${weekRange(SAMPLE_WEEK.lastWeek.start, intl)}`,
            pct: SAMPLE_WEEK.lastWeek.pct,
            trend: SAMPLE_WEEK.lastWeek.trend,
            weather: dict.weather[SAMPLE_WEEK.lastWeek.trend],
            lines: s.lastWeek,
          },
          months: SAMPLE_MONTHS.map((m, i) => ({
            name: s.months[i].name,
            line: s.months[i].line,
            pct: m.pct,
            trend: m.trend,
            weather: dict.weather[m.trend],
            current: !!m.current,
          })),
          years: YEARLY_RETURNS.map((y) => ({
            year: y.year,
            line: s.years[`y${y.year}` as keyof typeof s.years],
            pct: y.pct,
            trend: y.trend,
            weather: dict.weather[y.trend],
            current: !!y.sample,
          })),
        }}
        labels={{
          scales: b.scales,
          today: b.today,
          monthly: b.monthly,
          inProgress: b.inProgress,
          yearly: b.yearly,
          yearlyIntro: b.yearlyIntro,
          yearlyNote: b.yearlyNote,
          viewMode: dict.common.viewMode,
        }}
      />
      <p className="text-xs text-faint">{dict.common.notAdvice}</p>
    </Page>
  );
}
