// Real past market numbers for /then-vs-now. Like the why quiz they are fixed content, the same
// with sample or live data: `python -m ant_pipeline.past_markets` writes the file.
import type { Dictionary } from "@/i18n/dictionaries";
import type { CompareLine } from "@/components/past/CompareChart";
import { fmt } from "@/i18n/config";
import { fmtDay, fmtMonth, fmtSignedPct } from "@/lib/format";
import { FUND_KEYS, FUND_MONTHS, lastDate, lineAfter, PAST_TOPICS, startDate, type PastEvent, type PastEventKey, type PastMarkets, type PastTopic } from "@/lib/past-markets";
import file from "./past-markets.json";

export const PAST: PastMarkets = file as PastMarkets;

/** One line per event of a topic: US stocks, or oil for the same events. */
export function topicLines(topic: PastTopic, of: "market" | "oil", dict: Dictionary, intl: string): CompareLine[] {
  const { events, months } = PAST_TOPICS[topic];
  return events.map((e: PastEvent) => {
    const points = lineAfter(PAST[of], e.date, months);
    const note = fmt(dict.past.began, { date: fmtDay(e.date, intl), start: fmtMonth(startDate(PAST[of], e.date), intl) });
    const last = points.at(-1);
    return {
      key: e.key,
      name: dict.past.events[e.key as PastEventKey],
      note: e.now && last ? `${note} · ${fmt(dict.past.soFar, { pct: fmtSignedPct(last.pct, intl), date: fmtMonth(lastDate(PAST[of]), intl) })}` : note,
      points,
      strong: e.now,
    };
  });
}

/** One line per fund, all from the same starting point. */
export const fundLines = (funds: NonNullable<PastMarkets["funds"]>, date: string, dict: Dictionary): CompareLine[] =>
  FUND_KEYS.map((key) => ({ key, name: dict.past.funds[key], note: key, points: lineAfter(funds[key], date, FUND_MONTHS), strong: key === "SPY" }));

export const eventDate = (key: PastEventKey): string =>
  Object.values(PAST_TOPICS).flatMap((t): readonly PastEvent[] => t.events).find((e) => e.key === key)!.date;
