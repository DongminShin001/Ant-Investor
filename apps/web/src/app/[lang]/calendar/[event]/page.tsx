import { ChevronLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DueTime } from "@/components/LocalTime";
import { NotReady } from "@/components/ContentStatus";
import { Chip, MoreLink, Page, PageTitle, Swap } from "@/components/ui";
import { getPiece } from "@/content";
import { IS_SAMPLE } from "@/content/mode";
import { fmt, LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { CALENDAR_KEYS, OFFICIAL_PAGES, type CalendarKey } from "@/lib/numbers";

/** Reports whose numbers are on our site; the others link to the official result. */
const WITH_NUMBERS: readonly CalendarKey[] = ["cpi", "jobs", "fed"];

export function generateStaticParams() {
  return CALENDAR_KEYS.map((event) => ({ event }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/calendar/[event]">): Promise<Metadata> {
  const { event } = await params;
  const { dict } = await getI18n();
  const e = CALENDAR_KEYS.find((k) => k === event);
  if (!e) return {};
  const { name, why } = dict.labels.calendar[e];
  return pageMeta({ path: `/calendar/${e}`, title: fmt(dict.seo.calendar, { name }), description: why });
}

// Built ahead of time without <Suspense>, so the text is in the first HTML (see the stock page).
export const ensureStatic = "navigation";

export default async function EventPage({ params }: PageProps<"/[lang]/calendar/[event]">) {
  const { event } = await params;
  return <EventContent eventKey={event} />;
}

/** Result against the value before it, from the numbers alone. Null when there is nothing to compare. */
function comparison(value: string, before: string, ev: Dictionary["events"]) {
  const [now, then] = [value, before].map((text) => parseFloat(text.replace(/,/g, "")));
  if (Number.isNaN(now) || Number.isNaN(then)) return null;
  if (now === then) return ev.same;
  return now > then ? ev.higher : ev.lower;
}

function OfficialLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold underline underline-offset-2" target="_blank" rel="noopener noreferrer">
      {children} <ExternalLink className="h-4 w-4" aria-hidden />
    </a>
  );
}

function Stat({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`space-y-1.5 rounded-2xl p-5 ${strong ? "bg-ink text-on-ink" : "bg-panel-2"}`}>
      <div className={`text-sm ${strong ? "text-ink-muted" : "text-faint"}`}>{label}</div>
      <div className="num text-3xl font-bold sm:text-4xl">{value}</div>
    </div>
  );
}

async function EventContent({ eventKey }: { eventKey: string }) {
  const { locale, dict } = await getI18n();
  const key = CALENDAR_KEYS.find((k) => k === eventKey);
  if (!key) notFound();
  const calendar = await getPiece("calendar");
  const e = calendar?.value.find((c) => c.key === key);
  const label = dict.labels.calendar[key];
  if (!calendar || !e)
    return (
      <Page>
        <PageTitle title={label.name} />
        <NotReady dict={dict} />
      </Page>
    );
  const intl = LOCALE_META[locale].intl;
  const ev = dict.events;
  const pages = OFFICIAL_PAGES[key];
  const day = (iso: string) => new Date(iso).toLocaleDateString(intl, { month: "long", day: "numeric", timeZone: "America/New_York" });

  return (
    <div className="mx-auto w-full max-w-wide space-y-7 px-4 pb-16 pt-6 sm:px-8 sm:pt-8 xl:grid xl:grid-cols-2 xl:items-start xl:gap-6 xl:space-y-0 xl:px-10">
      <Link href={`/${locale}`} className="col-span-full inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="h-4 w-4" aria-hidden /> {dict.notFound.back}
      </Link>

      <section className="space-y-7 rounded-3xl border border-border bg-panel p-6 sm:p-9">
        <div className="space-y-3">
          <Chip tone={e.impact === "high" ? "alert" : e.impact === "medium" ? "soft" : "neutral"}>{dict.calendar.impact[e.impact]}</Chip>
          <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl">
            <Swap easy={label.easy} adv={label.name} />
          </h1>
          <p className="text-sm text-faint adv:hidden">{label.name}</p>
        </div>

        <div className="space-y-2 rounded-2xl bg-panel-2 p-5">
          <h2 className="text-sm text-faint">{ev.nextRelease}</h2>
          <p className="text-2xl font-bold sm:text-3xl">{day(e.next)}</p>
          <p className="text-sm text-muted">
            <DueTime iso={e.next} intl={intl} nyLabel={dict.time.ny} due={IS_SAMPLE ? undefined : dict.calendar.due} />
          </p>
          <p className="text-[15px] leading-relaxed text-muted">
            {ev.dates} {WITH_NUMBERS.includes(key) && ev.noGuess}
          </p>
          <OfficialLink href={pages.schedule}>{ev.schedule}</OfficialLink>
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-bold">{ev.whyMatters}</h2>
          <p className="text-[17px] leading-relaxed">{label.why}</p>
        </div>
        <div className="space-y-2 easy:hidden">
          <h2 className="text-lg font-bold">{ev.details}</h2>
          <p className="text-[17px] leading-relaxed">{label.details}</p>
        </div>
      </section>

      {e.last && (
        <section className="space-y-6 rounded-3xl border border-border bg-panel p-6 sm:p-9">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-black">{ev.lastRelease}</h2>
            <span className="text-sm text-faint">{day(e.last.date)}</span>
          </div>
          {e.last.results.map((r) => (
            <div key={r.number} className="space-y-2.5">
              <h3 className="text-[15px] font-bold">{dict.labels.numbers[r.number]}</h3>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <Stat label={ev.now} value={r.value} strong />
                <Stat label={ev.before} value={r.before} />
              </div>
              <p className="text-[17px]">{comparison(r.value, r.before, ev)}</p>
            </div>
          ))}
          {e.last.results.length === 0 && <p className="leading-relaxed text-muted">{WITH_NUMBERS.includes(key) ? ev.waiting : ev.elsewhere}</p>}
          <OfficialLink href={pages.result}>{ev.official}</OfficialLink>
        </section>
      )}

      {WITH_NUMBERS.includes(key) && (
        <section className="col-span-full flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-cream p-6 sm:px-8">
          <p className="text-lg font-bold">{dict.numbers.title}</p>
          <MoreLink href={`/${locale}/numbers`}>{dict.home2.indicesMore}</MoreLink>
        </section>
      )}

      <p className="col-span-full text-xs text-faint">
        {IS_SAMPLE ? dict.common.sample : fmt(ev.retrieved, { date: day(calendar.updatedAt) })} · {dict.time.note} {dict.common.notAdvice}
      </p>
    </div>
  );
}
