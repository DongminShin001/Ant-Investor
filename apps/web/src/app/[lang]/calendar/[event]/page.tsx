import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Change } from "@/components/Change";
import { LocalTime } from "@/components/LocalTime";
import { NotReady } from "@/components/ContentStatus";
import { Chip, MoreLink, Page, PageTitle } from "@/components/ui";
import { getContent } from "@/content";
import { IS_SAMPLE } from "@/content/mode";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { CALENDAR_KEYS } from "@/lib/numbers";

export function generateStaticParams() {
  return CALENDAR_KEYS.map((event) => ({ event }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/calendar/[event]">): Promise<Metadata> {
  const { event } = await params;
  const { dict } = await getI18n();
  const e = CALENDAR_KEYS.find((k) => k === event);
  return e ? { title: dict.labels.calendar[e].name } : {};
}

export default function EventPage({ params }: PageProps<"/[lang]/calendar/[event]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-[70vh] w-full max-w-4xl animate-pulse px-4 py-6" />}>
      {params.then(({ event }) => (
        <EventContent eventKey={event} />
      ))}
    </Suspense>
  );
}

/** Result vs expectation, from the numbers alone (no guessing). */
function verdict(actual: string, expected: string, ev: Dictionary["events"]) {
  const a = parseFloat(actual.replace(/[^\d.-]/g, ""));
  const x = parseFloat(expected.replace(/[^\d.-]/g, ""));
  if (actual === expected || Number.isNaN(a) || Number.isNaN(x) || a === x) return ev.inline;
  return a > x ? ev.hotter : ev.cooler;
}

function Stat({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`space-y-1.5 rounded-2xl p-5 ${strong ? "bg-ink text-on-ink" : "bg-panel-2"}`}>
      <div className={`text-sm ${strong ? "text-ink-muted" : "text-faint"}`}>{label}</div>
      <div className="num text-3xl font-bold sm:text-4xl">{value}</div>
    </div>
  );
}

const STATUS_TONE = { upcoming: "neutral", released: "good", delayed: "soft" } as const;

async function EventContent({ eventKey }: { eventKey: string }) {
  const { locale, dict } = await getI18n();
  const [events, recaps] = await Promise.all([getContent("calendar"), getContent("calendarRecaps")]);
  const key = CALENDAR_KEYS.find((k) => k === eventKey);
  if (!key) notFound();
  const e = events?.find((c) => c.key === key);
  if (!e)
    return (
      <Page>
        <PageTitle title={dict.labels.calendar[key].name} />
        <NotReady dict={dict} />
      </Page>
    );
  const recap = recaps?.[key];
  const intl = LOCALE_META[locale].intl;
  const ev = dict.events;
  const label = dict.labels.calendar[e.key];
  const lastDate = new Date(e.last.date).toLocaleDateString(intl, { month: "long", day: "numeric", timeZone: "America/New_York" });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-7 px-4 pb-16 pt-6 sm:px-8 sm:pt-8">
      <Link href={`/${locale}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="h-4 w-4" aria-hidden /> {dict.notFound.back}
      </Link>

      <section className="space-y-7 rounded-3xl border border-border bg-panel p-6 sm:p-9">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={STATUS_TONE[e.status]}>{ev.status[e.status]}</Chip>
            <Chip tone={e.impact === "high" ? "alert" : e.impact === "medium" ? "soft" : "neutral"}>{dict.calendar.impact[e.impact]}</Chip>
            <span className="text-sm text-faint">
              <LocalTime iso={e.date} intl={intl} nyLabel={dict.time.ny} />
            </span>
          </div>
          <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl">{label.name}</h1>
        </div>

        {e.status === "released" && e.actual ? (
          <>
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <Stat label={ev.actual} value={e.actual} strong />
              <Stat label={ev.expected} value={e.expected} />
              <Stat label={ev.previous} value={e.previous} />
            </div>
            <p className="text-xl font-bold">{verdict(e.actual, e.expected, ev)}</p>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <Stat label={ev.expected} value={e.expected} />
              <Stat label={ev.previous} value={e.previous} />
            </div>
            <p className="rounded-2xl bg-panel-2 px-5 py-4 text-[15px] leading-relaxed text-muted">
              {e.status === "delayed" ? ev.delayedNote : ev.noGuess}
            </p>
          </>
        )}

        <div className="space-y-2">
          <h2 className="text-lg font-bold">{ev.whyMatters}</h2>
          <p className="text-[17px] leading-relaxed">{label.why}</p>
        </div>
      </section>

      {/* The last release, so readers see what a result looks like and how the market reacted. */}
      <section className="space-y-6 rounded-3xl border border-border bg-panel p-6 sm:p-9">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-black">{ev.lastRelease}</h2>
          <span className="text-sm text-faint">{lastDate}</span>
        </div>
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <Stat label={ev.actual} value={e.last.actual} strong />
          <Stat label={ev.expected} value={e.last.expected} />
          <Stat label={ev.previous} value={e.last.previous} />
        </div>
        <p className="text-lg leading-relaxed">
          <span className="font-bold">{verdict(e.last.actual, e.last.expected, ev)}.</span> {recap?.date === e.last.date.slice(0, 10) && recap.text}
        </p>
        <div className="space-y-3">
          <h3 className="text-[15px] font-bold">{ev.reaction}</h3>
          <dl className="flex flex-wrap gap-8">
            <div>
              <dt className="text-sm text-faint">{ev.sp500}</dt>
              <dd className="text-xl">
                <Change pct={e.last.sp500Pct} />
              </dd>
            </div>
            <div>
              <dt className="text-sm text-faint">{ev.t10}</dt>
              <dd className="num text-xl font-semibold">{e.last.t10}</dd>
            </div>
          </dl>
        </div>
      </section>

      {e.number && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-cream p-6 sm:px-8">
          <div className="space-y-1">
            <span className="text-sm font-bold text-on-soft">{ev.linked}</span>
            <p className="text-lg font-bold">{dict.labels.numbers[e.number]}</p>
          </div>
          <MoreLink href={`/${locale}/numbers`}>{dict.numbers.title}</MoreLink>
        </section>
      )}

      <p className="text-xs text-faint">
        {IS_SAMPLE && `${dict.common.sample} · `}
        {dict.time.note} {dict.common.notAdvice}
      </p>
    </div>
  );
}
