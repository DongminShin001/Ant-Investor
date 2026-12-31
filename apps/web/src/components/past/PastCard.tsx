import { ChevronDown } from "lucide-react";
import { PAST, topicLines } from "@/content/past";
import { fmt, LOCALE_META, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fmtDay, fmtNum, fmtSignedPct } from "@/lib/format";
import { closestEvent, countUp, FACT_KEYS, factsAt, lastDate, PAST_TOPICS, type PastEvent, type PastEventKey, type PastFacts, type PastTopic } from "@/lib/past-markets";
import { Card, Chip, SectionTitle } from "../ui";
import { CompareChart, type CompareLabels } from "./CompareChart";

export const compareLabels = (dict: Dictionary, chart: string): CompareLabels => {
  const { start, months, year, years, hide, show } = dict.past;
  return { chart, start, months, year, years, hide, show };
};

/** What the economy looked like when each event began: the reason the lines differ is often here. */
function EventFacts({ topic, intl, dict }: { topic: PastTopic; intl: string; dict: Dictionary }) {
  if (!PAST.inflation || !PAST.jobless) return null;
  const t = dict.past.facts;
  const events: readonly PastEvent[] = PAST_TOPICS[topic].events;
  const name = (e: PastEvent) => dict.past.events[e.key as PastEventKey];
  const closest = closestEvent(PAST, events);
  const cell = (facts: PastFacts, key: keyof PastFacts) => {
    const v = facts[key];
    return v === null ? "–" : key === "oilYear" ? fmtSignedPct(v, intl, 0) : `${fmtNum(v, intl, 1)}%`;
  };
  const row = (key: string, label: string, facts: PastFacts, strong?: boolean) => (
    <tr key={key} className="border-t border-border">
      <th scope="row" className={`py-2 text-left ${strong ? "font-bold" : "font-normal"}`}>
        {label}
      </th>
      {FACT_KEYS.map((k) => (
        <td key={k} className="num py-2 pl-2 text-right">
          {cell(facts, k)}
        </td>
      ))}
    </tr>
  );
  return (
    <div className="space-y-2 rounded-2xl bg-panel-2 px-4 py-2">
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-bold [&::-webkit-details-marker]:hidden">
          {t.title}
          <ChevronDown className="h-5 w-5 shrink-0 text-faint transition group-open:rotate-180" aria-hidden />
        </summary>
        <p className="pb-2 text-xs text-faint">{t.sub}</p>
      <table className="w-full text-sm">
        <thead>
          <tr className="align-bottom text-xs text-faint">
            <td />
            {FACT_KEYS.map((k) => (
              <th key={k} scope="col" className="pb-1 pl-2 text-right font-medium">
                {t[k]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {events.map((e) => row(e.key, name(e), factsAt(PAST, e.date), e.now))}
          {row("today", t.today, factsAt(PAST), true)}
        </tbody>
      </table>
      </details>
      {closest && <p className="pb-2 text-sm text-muted">{fmt(t.closest, { now: name(closest.now), then: name(closest.then) })}</p>}
    </div>
  );
}

/** One comparison: the same kind of event, then and now. */
export function PastCard({ topic, of = "market", locale, dict, compact, action }: { topic: PastTopic; of?: "market" | "oil"; locale: Locale; dict: Dictionary; compact?: boolean; action?: React.ReactNode }) {
  const t = dict.past;
  const intl = LOCALE_META[locale].intl;
  const words = t.topics[of === "oil" ? "oil" : topic];
  const { months, marks } = PAST_TOPICS[topic];
  const lines = topicLines(topic, of, dict, intl);
  return (
    <Card id={of === "oil" ? "oil" : topic} className="min-w-0 scroll-mt-28 space-y-4 p-5 sm:p-8">
      <SectionTitle title={words.title} sub={words.sub} action={action} />
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-faint">
        <Chip tone="soft">{t.real}</Chip>
        <span>{fmt(t.asOf, { date: fmtDay(lastDate(PAST[of]), intl) })}</span>
        {lines.some((l) => l.strong) && <span>{t.now}</span>}
      </p>
      <p className="font-bold">{fmt(words.up, countUp(lines.map((l) => l.points), 12))}</p>
      <CompareChart lines={lines} months={months} marks={marks} labels={compareLabels(dict, `${words.title}. ${words.sub}`)} intl={intl} compact={compact} />
      {!compact && of === "market" && <EventFacts topic={topic} intl={intl} dict={dict} />}
    </Card>
  );
}
