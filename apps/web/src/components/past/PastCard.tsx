import { PAST, topicLines } from "@/content/past";
import { fmt, LOCALE_META, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fmtDay } from "@/lib/format";
import { countUp, lastDate, PAST_TOPICS, type PastTopic } from "@/lib/past-markets";
import { Card, Chip, SectionTitle } from "../ui";
import { CompareChart, type CompareLabels } from "./CompareChart";

export const compareLabels = (dict: Dictionary, chart: string): CompareLabels => {
  const { start, months, year, years, hide, show } = dict.past;
  return { chart, start, months, year, years, hide, show };
};

/** One comparison: the same kind of event, then and now. */
export function PastCard({ topic, of = "market", locale, dict, compact, action }: { topic: PastTopic; of?: "market" | "oil"; locale: Locale; dict: Dictionary; compact?: boolean; action?: React.ReactNode }) {
  const t = dict.past;
  const intl = LOCALE_META[locale].intl;
  const words = t.topics[of === "oil" ? "oil" : topic];
  const { months, marks } = PAST_TOPICS[topic];
  const lines = topicLines(topic, of, dict, intl);
  return (
    <Card className="min-w-0 space-y-4 p-5 sm:p-8">
      <SectionTitle title={words.title} sub={words.sub} action={action} />
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-faint">
        <Chip tone="soft">{t.real}</Chip>
        <span>{fmt(t.asOf, { date: fmtDay(lastDate(PAST[of]), intl) })}</span>
        <span>{t.now}</span>
      </p>
      <p className="font-bold">{fmt(words.up, countUp(lines.map((l) => l.points), 12))}</p>
      <CompareChart lines={lines} months={months} marks={marks} labels={compareLabels(dict, `${words.title}. ${words.sub}`)} intl={intl} compact={compact} />
    </Card>
  );
}
