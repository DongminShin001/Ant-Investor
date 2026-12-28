import type { Metadata } from "next";
import Link from "next/link";
import { Card, Chip, Page, PageTitle, SectionTitle, StepNum } from "@/components/ui";
import { getContent } from "@/content";
import { IS_SAMPLE } from "@/content/mode";
import type { AccuracyWeek } from "@/content/types";
import { fmt, LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { fmtDay } from "@/lib/format";
import { pageAlternates } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getI18n();
  return { title: dict.accuracy.title, description: dict.accuracy.intro, alternates: pageAlternates("/accuracy", locale) };
}

const PARTS = ["right", "partly", "wrong", "unclear"] as const;
const BAR: Record<(typeof PARTS)[number], string> = {
  right: "bg-foreground",
  partly: "bg-accent-bg",
  wrong: "bg-alert",
  unclear: "bg-ghost",
};

const total = (w: AccuracyWeek) => PARTS.reduce((n, p) => n + w[p], 0);

/** The public report on our own explanations, mistakes included. */
export default async function AccuracyPage() {
  const { locale, dict } = await getI18n();
  const intl = LOCALE_META[locale].intl;
  const a = dict.accuracy;
  const [weeks, fixes] = await Promise.all([getContent("accuracyWeeks"), getContent("corrections")]);

  return (
    <Page narrow>
      <PageTitle title={a.title} intro={a.intro} />

      {IS_SAMPLE && (
        <p>
          <Chip tone="soft">{a.example}</Chip>
        </p>
      )}

      {!weeks?.length ? (
        <Card className="p-6 text-muted">{a.empty}</Card>
      ) : (
        weeks.map((w) => (
          <Card key={w.start} className="space-y-4 p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-black sm:text-2xl">{fmt(a.score, { right: w.right, total: total(w) })}</h2>
              <span className="text-sm text-faint">{fmt(a.week, { date: fmtDay(w.start, intl) })}</span>
            </div>
            <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
              {PARTS.map((p) => w[p] > 0 && <span key={p} className={BAR[p]} style={{ flexGrow: w[p] }} />)}
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
              {PARTS.map((p) => (
                <div key={p}>
                  <dt className="flex items-center gap-1.5 text-muted">
                    <span className={`h-2.5 w-2.5 rounded-full ${BAR[p]}`} aria-hidden /> {a.counts[p]}
                  </dt>
                  <dd className="num text-lg font-bold">{w[p]}</dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-faint">{fmt(a.reports, { n: w.reports })}</p>
          </Card>
        ))
      )}

      <section className="space-y-4">
        <SectionTitle title={a.fixesTitle} />
        {!fixes?.length ? (
          <p className="text-muted">{a.fixesEmpty}</p>
        ) : (
          fixes.map((c) => (
            <Card key={`${c.ticker}-${c.time}`} className="space-y-3 p-6">
              <p className="flex flex-wrap items-center gap-2 text-sm text-faint">
                <Link href={`/${locale}/stock/${c.ticker}`} className="num font-bold text-foreground underline">
                  {c.ticker}
                </Link>
                {fmtDay(c.time, intl)}
              </p>
              <p className="text-sm text-muted">
                {dict.trust.before}: <s>{c.said}</s>
              </p>
              <p className="font-medium">
                {dict.trust.after}: {c.fixed}
              </p>
              <p className="text-xs text-faint">{fmt(dict.trust.corrected, { date: fmtDay(c.correctedAt, intl) })}</p>
            </Card>
          ))
        )}
      </section>

      <section className="space-y-4">
        <SectionTitle title={a.howTitle} />
        <ol className="space-y-3">
          {a.how.map((step, i) => (
            <li key={step} className="flex items-start gap-3">
              <StepNum n={i + 1} />
              <span className="pt-0.5 leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </Page>
  );
}
