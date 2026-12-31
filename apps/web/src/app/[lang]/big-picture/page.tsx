import type { Metadata } from "next";
import { BigPictureTabs } from "@/components/big-picture/BigPictureTabs";
import { NotReady } from "@/components/ContentStatus";
import { MoreLink, Page, PageTitle } from "@/components/ui";
import { getContent } from "@/content";
import { LOCALE_META } from "@/i18n/config";
import { PricesLater } from "@/components/news/PricesLater";
import { SHOW_PRICES } from "@/content/mode";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";
import { PAST_YEARS } from "@/lib/history";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/big-picture", title: dict.bigPicture.title, description: dict.bigPicture.intro, index: SHOW_PRICES });
}

/** "Mon Dec 7 – Fri Dec 11" style range in the reader's language. */
function weekRange(startIso: string, intl: string) {
  const start = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(start.getTime() + 4 * 86_400_000);
  const f = new Intl.DateTimeFormat(intl, { month: "short", day: "numeric", timeZone: "UTC" });
  return f.formatRange(start, end);
}

const monthName = (month: string, intl: string) =>
  new Intl.DateTimeFormat(intl, { month: "long", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));

export default async function BigPicturePage() {
  if (!SHOW_PRICES) return <PricesLater />;
  const { locale, dict } = await getI18n();
  const intl = LOCALE_META[locale].intl;
  const b = dict.bigPicture;
  const [week, weekLines, months, monthLines, year, yearLine] = await Promise.all([
    getContent("weekMoves"),
    getContent("weekLines"),
    getContent("monthMoves"),
    getContent("monthLines"),
    getContent("yearMove"),
    getContent("yearLine"),
  ]);
  if (!week || !months)
    return (
      <Page>
        <PageTitle title={b.title} intro={b.intro} />
        <NotReady dict={dict} />
      </Page>
    );
  const years = [
    ...PAST_YEARS.map((y) => ({ ...y, line: dict.labels.pastYears[`y${y.year}`], current: false })),
    ...(year ? [{ ...year, line: yearLine?.year === year.year ? yearLine.text : "", current: true }] : []),
  ];

  return (
    <Page>
      <PageTitle title={b.title} intro={b.intro}>
        <MoreLink href={`/${locale}/big-moves`}>{b.pastMoves}</MoreLink>
      </PageTitle>
      <BigPictureTabs
        intl={intl}
        data={{
          week: {
            title: `${b.thisWeek} · ${weekRange(week.start, intl)}`,
            days: week.days.map(({ date, pct }, i) => ({
              name: b.dayNames[new Date(`${date}T00:00:00Z`).getUTCDay() - 1],
              line: weekLines?.days[date] ?? "",
              pct,
              today: i === week.days.length - 1,
            })),
          },
          lastWeek: {
            title: `${b.lastWeek} · ${weekRange(week.lastWeek.start, intl)}`,
            pct: week.lastWeek.pct,
            trend: week.lastWeek.trend,
            weather: dict.weather[week.lastWeek.trend],
            lines: weekLines?.lastWeek ?? [],
          },
          months: months.map((m, i) => ({
            name: monthName(m.month, intl),
            line: monthLines?.[m.month] ?? "",
            pct: m.pct,
            trend: m.trend,
            weather: dict.weather[m.trend],
            current: i === 0,
          })),
          years: years.map((y) => ({
            year: y.year,
            line: y.line,
            pct: y.pct,
            trend: y.trend,
            weather: dict.weather[y.trend],
            current: y.current,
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
