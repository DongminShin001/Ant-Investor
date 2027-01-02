import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getContent } from "@/content";
import { IS_SAMPLE } from "@/content/mode";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { NotReady } from "./ContentStatus";
import { KeyNumbersHome } from "./numbers/KeyNumbersHome";
import { DueTime, LocalDay } from "./LocalTime";
import { Panel } from "./Panel";
import { Chip, MoreLink, Swap } from "./ui";

async function numberItems(dict: Dictionary) {
  const [numbers, latestNotes] = await Promise.all([getContent("numbers"), getContent("numberNotes")]);
  const notes: typeof latestNotes = { ...dict.labels.numberNotes, ...latestNotes };
  return numbers?.map((n) => ({
    key: n.key,
    name: dict.labels.numbers[n.key],
    note: notes[n.key],
    value: n.value,
  }));
}

/** The pinned numbers as a row of tiles across the page, for a home page without prices. */
export async function NumberRow({ dict, locale }: { dict: Dictionary; locale: string }) {
  const items = await numberItems(dict);
  return (
    <section className="space-y-1 sm:space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm text-faint">{dict.macro.title}</h2>
        <MoreLink href={`/${locale}/numbers`}>{dict.home2.numbersMore}</MoreLink>
      </div>
      {items ? <KeyNumbersHome items={items} tiles /> : <NotReady dict={dict} />}
    </section>
  );
}

/** Pinned "big numbers to know" (up to 4, chosen on /numbers). */
export async function MacroPanel({ dict, locale }: { dict: Dictionary; locale: string }) {
  const items = await numberItems(dict);
  return (
    <Panel title={dict.macro.title} action={<MoreLink href={`/${locale}/numbers`}>{dict.home2.numbersMore}</MoreLink>}>
      {items ? <KeyNumbersHome items={items} /> : <NotReady dict={dict} />}
    </Panel>
  );
}

const IMPACT_TONE = { high: "alert", medium: "soft", low: "neutral" } as const;

/** The next date of each big report, in the reader's time zone, linking to its last result. */
export async function CalendarPanel({ dict, intl, locale }: { dict: Dictionary; intl: string; locale: string }) {
  const events = await getContent("calendar");
  return (
    <Panel title={dict.calendar.title}>
      {!events && <NotReady dict={dict} />}
      <ul className="space-y-1">
        {events?.map((e) => (
          <li key={e.key}>
            <Link href={`/${locale}/calendar/${e.key}`} className="flex items-center gap-3.5 rounded-2xl py-2 hover:bg-panel-2/60">
              <span
                className={`flex h-12 w-12 shrink-0 items-center flex-col justify-center rounded-xl text-sm font-bold leading-tight ${
                  e.impact === "high" ? "bg-ink text-on-ink" : "bg-panel-2"
                }`}
              >
                <LocalDay iso={e.next} intl={intl} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium">
                  <Swap easy={dict.labels.calendar[e.key].easy} adv={dict.labels.calendar[e.key].name} />
                </span>
                <span className="block text-xs text-faint">
                  <DueTime iso={e.next} intl={intl} nyLabel={dict.time.ny} due={IS_SAMPLE ? undefined : dict.calendar.due} />
                </span>
              </span>
              <Chip tone={IMPACT_TONE[e.impact]}>{dict.calendar.impact[e.impact]}</Chip>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-xs text-faint">{dict.time.note}</p>
    </Panel>
  );
}

export function TodaysWord({ dict, locale }: { dict: Dictionary; locale: string }) {
  const term = dict.learn.terms.shortCovering;
  return (
    <section className="space-y-1.5 rounded-3xl border border-border bg-panel p-5 md:space-y-2.5 md:p-6">
      <span className="text-sm font-bold text-accent">{dict.home.todaysWord}</span>
      <h3 className="text-xl font-black md:text-2xl">{term.term}</h3>
      <p className="text-[15px] leading-relaxed text-muted">{term.short}</p>
      <Link href={`/${locale}/learn#shortCovering`} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold">
        {dict.home.learnMore} <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </section>
  );
}

export function ProCard({ dict, locale }: { dict: Dictionary; locale: string }) {
  return (
    <Link href={`/${locale}/pro`} className="block rounded-3xl bg-ink p-5 md:space-y-4 md:p-7 text-on-ink">
      <span className="flex items-center gap-2.5 text-sm font-bold text-accent-bg">
        <span className="h-3 w-3 rounded-full bg-accent-bg" aria-hidden />
        {dict.pro.title}
        <ArrowRight className="ml-auto h-4 w-4 md:hidden" aria-hidden />
      </span>
      <ul className="space-y-2.5 text-[15px] leading-snug max-md:hidden">
        {dict.pro.items.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
      <span className="inline-flex items-center gap-1 text-sm font-bold text-accent-bg max-md:hidden">
        {dict.home2.proCta} <ArrowRight className="h-4 w-4" aria-hidden />
      </span>
    </Link>
  );
}
