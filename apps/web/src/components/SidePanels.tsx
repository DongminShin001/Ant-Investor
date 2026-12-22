import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getContent } from "@/content";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { NotReady } from "./ContentStatus";
import { KeyNumbersHome } from "./numbers/KeyNumbersHome";
import { LocalDay, LocalTime } from "./LocalTime";
import { Chip, MoreLink } from "./ui";

export function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl border border-border bg-panel p-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[17px] font-bold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Pinned "big numbers to know" (up to 4, chosen on /numbers). */
export async function MacroPanel({ dict, locale }: { dict: Dictionary; locale: string }) {
  const [numbers, latestNotes] = await Promise.all([getContent("numbers"), getContent("numberNotes")]);
  const notes: typeof latestNotes = { ...dict.labels.numberNotes, ...latestNotes };
  const items = numbers?.map((n) => ({
    key: n.key,
    name: dict.labels.numbers[n.key],
    note: notes[n.key],
    value: n.value,
  }));
  return (
    <Panel title={dict.macro.title} action={<MoreLink href={`/${locale}/numbers`}>{dict.home2.numbersMore}</MoreLink>}>
      {items ? <KeyNumbersHome items={items} /> : <NotReady dict={dict} />}
    </Panel>
  );
}

const IMPACT_TONE = { high: "alert", medium: "soft", low: "neutral" } as const;

/** This week's releases, in the reader's time zone, each linking to its result page. */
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
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                  e.impact === "high" ? "bg-ink text-on-ink" : "bg-panel-2"
                }`}
              >
                <LocalDay iso={e.date} intl={intl} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium">{dict.labels.calendar[e.key].name}</span>
                <span className="block text-xs text-faint">
                  <LocalTime iso={e.date} intl={intl} nyLabel={dict.time.ny} withDay={false} />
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
    <section className="space-y-2.5 rounded-3xl border border-border bg-panel p-6">
      <span className="text-sm font-bold text-accent">{dict.home.todaysWord}</span>
      <h3 className="text-2xl font-black">{term.term}</h3>
      <p className="text-[15px] leading-relaxed text-muted">{term.short}</p>
      <Link href={`/${locale}/learn#shortCovering`} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold">
        {dict.home.learnMore} <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </section>
  );
}

export function ProCard({ dict, locale }: { dict: Dictionary; locale: string }) {
  return (
    <Link href={`/${locale}/pro`} className="block space-y-4 rounded-3xl bg-ink p-7 text-on-ink">
      <span className="flex items-center gap-2.5 text-sm font-bold text-accent-bg">
        <span className="h-3 w-3 rounded-full bg-accent-bg" aria-hidden />
        {dict.pro.title}
      </span>
      <ul className="space-y-2.5 text-[15px] leading-snug">
        {dict.pro.items.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
      <span className="inline-flex items-center gap-1 text-sm font-bold text-accent-bg">
        {dict.home2.proCta} <ArrowRight className="h-4 w-4" aria-hidden />
      </span>
    </Link>
  );
}
