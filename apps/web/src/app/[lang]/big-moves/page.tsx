import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { NotReady } from "@/components/ContentStatus";
import { JournalOnStormDay } from "@/components/journal/JournalNotes";
import { Page, PageTitle, StepNum, WeatherGlyph } from "@/components/ui";
import { getContent } from "@/content";
import { IS_SAMPLE, SHOW_PRICES } from "@/content/mode";
import { fmt, LOCALE_META } from "@/i18n/config";
import { PricesLater } from "@/components/news/PricesLater";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";
import { fmtDay, fmtNum, fmtSignedPct } from "@/lib/format";
import { PAST_DROPS } from "@/lib/history";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/big-moves", title: dict.bigMoves.title, description: dict.bigMoves.intro, index: SHOW_PRICES });
}

/** Where the drawdown bar ends (−35%), and the zone sizes on it. */
const SCALE = 35;
const ZONES = [
  { key: "normal", size: 10, cls: "bg-panel-2" },
  { key: "correction", size: 10, cls: "bg-soft" },
  { key: "bear", size: 15, cls: "bg-down-soft" },
] as const;

/** What a big-move day looks like: context first (sample scenario until real data). */
export default async function BigMovesPage() {
  if (!SHOW_PRICES) return <PricesLater />;
  const { locale, dict } = await getI18n();
  const intl = LOCALE_META[locale].intl;
  const m = dict.bigMoves;
  const [storm, sentence] = await Promise.all([getContent("bigMove"), getContent("bigMoveSentence")]);
  if (!storm)
    return (
      <Page>
        <PageTitle title={m.title} intro={m.intro} />
        <NotReady dict={dict} />
      </Page>
    );
  const marker = (Math.abs(storm.fromPeakPct) / SCALE) * 100;
  const fromPeak = fmtSignedPct(storm.fromPeakPct, intl);

  return (
    <Page>
      <PageTitle title={m.title} intro={m.intro} />

      {/* What happened */}
      <section className="flex flex-wrap rounded-3xl bg-ink text-on-ink">
        <div className="flex min-w-0 flex-[3_1_520px] flex-col gap-5 p-6 sm:p-10">
          <span className="text-sm font-bold text-accent-bg">
            {IS_SAMPLE ? m.scenario : m.latest} · {fmtDay(storm.date, intl)}
          </span>
          <div className="flex flex-wrap items-center gap-6">
            <WeatherGlyph trend="down" storm className="h-20 w-20 sm:h-24 sm:w-24" />
            <div className="space-y-1.5">
              <p className="text-5xl font-black leading-none tracking-tighter text-white sm:text-6xl">{m.stormWord}</p>
              <p className="text-base text-ink-muted">{m.stormSub}</p>
            </div>
          </div>
          <p className="text-lg font-medium leading-relaxed text-white sm:text-xl">{sentence?.date === storm.date ? sentence.text : dict.common.notReady}</p>
        </div>
        <dl className="flex min-w-0 flex-[2_1_300px] flex-col justify-center gap-5 border-t border-ink-line p-6 sm:p-10 md:border-l md:border-t-0">
          <div>
            <dt className="text-sm text-ink-muted">{m.today}</dt>
            <dd className="num text-4xl font-bold">▼ {fmtNum(Math.abs(storm.sp500Pct), intl, 1)}%</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-muted">{m.fromPeak}</dt>
            <dd className="num text-4xl font-bold text-white">{fromPeak}</dd>
          </div>
          <div>
            <dt className="text-sm text-ink-muted">{m.longWeather}</dt>
            <dd className="text-xl font-bold text-white">
              {dict.weather[storm.from]} → {dict.weather[storm.to]}
            </dd>
          </div>
        </dl>
      </section>

      {/* Where are we? */}
      <section className="space-y-6 rounded-3xl border border-border bg-panel p-6 sm:p-8">
        <div className="space-y-1.5">
          <h2 className="text-xl font-black sm:text-2xl">{m.whereTitle}</h2>
          <p className="text-[15px] leading-relaxed text-muted">{fmt(m.whereBody, { pct: `${fmtNum(Math.abs(storm.fromPeakPct), intl, 1)}%` })}</p>
        </div>
        <div className="relative pt-8" role="img" aria-label={fmt(m.now, { pct: fromPeak })}>
          <span className="num absolute top-0 -translate-x-1/2 whitespace-nowrap text-sm font-bold" style={{ left: `${marker}%` }}>
            {fmt(m.now, { pct: fromPeak })}
          </span>
          <span className="absolute top-6 h-9 w-[3px] -translate-x-1/2 rounded bg-foreground" style={{ left: `${marker}%` }} aria-hidden />
          <div className="flex h-4 gap-1" aria-hidden>
            {ZONES.map((z, i) => (
              <span
                key={z.key}
                className={`${z.cls} ${i === 0 ? "rounded-l-full" : ""} ${i === ZONES.length - 1 ? "rounded-r-full" : ""}`}
                style={{ flex: z.size }}
              />
            ))}
          </div>
          <div className="mt-3 flex gap-1 text-sm" aria-hidden>
            {ZONES.map((z, i) => (
              <span key={z.key} className="flex flex-col" style={{ flex: z.size }}>
                <span className="font-bold">{m.zones[z.key]}</span>
                <span className="num text-faint">{["0 ~ −10%", "−10 ~ −20%", "−20%+"][i]}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* History */}
      <section className="space-y-5 rounded-3xl border border-border bg-panel p-6 sm:p-8">
        <div className="space-y-1.5">
          <h2 className="text-xl font-black sm:text-2xl">{m.historyTitle}</h2>
          <p className="text-[15px] text-muted">{m.historyBody}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-separate border-spacing-0 text-[15px]">
            <thead>
              <tr className="text-left text-sm text-faint">
                <th scope="col" className="border-b border-border pb-3 pr-4 font-medium">{m.cols.event}</th>
                <th scope="col" className="border-b border-border pb-3 pr-4 text-right font-medium">{m.cols.drop}</th>
                <th scope="col" className="border-b border-border pb-3 pr-4 text-right font-medium">{m.cols.bottom}</th>
                <th scope="col" className="border-b border-border pb-3 text-right font-medium">{m.cols.recover}</th>
              </tr>
            </thead>
            <tbody>
              {m.history.map((h, i) => (
                <tr key={h.event}>
                  <th scope="row" className="border-b border-border py-4 pr-4 text-left font-bold">{h.event}</th>
                  <td className="num border-b border-border py-4 pr-4 text-right font-semibold text-down">{fmtSignedPct(PAST_DROPS[i], intl)}</td>
                  <td className="border-b border-border py-4 pr-4 text-right">{h.bottom}</td>
                  <td className="border-b border-border py-4 text-right">{h.recover}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs leading-relaxed text-faint">{m.historyNote}</p>
      </section>

      {/* Questions */}
      <section className="space-y-4">
        <h2 className="text-xl font-black sm:text-2xl">{m.questionsTitle}</h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {m.questions.map((q, i) => (
            <li key={q.q} className="space-y-2.5 rounded-2xl border border-border bg-panel p-6">
              <StepNum n={i + 1} />
              <p className="text-lg font-bold leading-snug">{q.q}</p>
              <p className="text-sm leading-relaxed text-faint">{q.a}</p>
            </li>
          ))}
        </ol>
      </section>

      <JournalOnStormDay
        locale={locale}
        intl={intl}
        labels={{ title: m.journalTitle, empty: m.journalEmpty, cta: m.journalCta, written: m.journalWritten }}
      />

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-border bg-panel p-6 sm:p-8">
        <div className="max-w-xl space-y-2">
          <h2 className="text-xl font-black">{m.alertTitle}</h2>
          <p className="text-[15px] leading-relaxed text-muted">{m.alertBody}</p>
        </div>
        <Link href={`/${locale}/start`} className="inline-flex min-h-12 items-center gap-1 rounded-full bg-ink px-6 font-bold text-on-ink">
          {m.alertCta} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </section>

      <p className="text-xs text-faint">{dict.common.notAdvice}</p>
    </Page>
  );
}
