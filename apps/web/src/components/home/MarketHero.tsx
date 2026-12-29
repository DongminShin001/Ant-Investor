import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getContent, getPiece } from "@/content";
import { IS_SAMPLE } from "@/content/mode";
import type { Content } from "@/content/types";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmtNum, fmtSignedPct } from "@/lib/format";
import { HOME_INDEX_KEYS } from "@/lib/numbers";
import { Change } from "../Change";
import { DataAge, NotReady } from "../ContentStatus";
import { Card, StepScale, Swap, WeatherGlyph } from "../ui";

/** Shown at the top of the home page only on big-move days. */
export function StormBanner({ storm, locale, intl, dict }: { storm: Content["bigMove"]; locale: string; intl: string; dict: Dictionary }) {
  const s = dict.home2.storm;
  return (
    <Link
      href={`/${locale}/big-moves`}
      className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-ink px-6 py-6 text-on-ink sm:px-7"
    >
      <span className="flex items-center gap-4">
        <WeatherGlyph trend="down" storm className="h-12 w-12" />
        <span className="space-y-1">
          <span className="block text-xl font-black">
            {s.title} · {dict.myIndex.sp500} <span className="num">{fmtSignedPct(storm.sp500Pct, intl)}</span>
          </span>
          <span className="block text-sm text-ink-muted">
            {fmt(s.sub, { from: dict.weather[storm.from], to: dict.weather[storm.to] })}
          </span>
        </span>
      </span>
      <span className="inline-flex min-h-11 items-center gap-1 rounded-full bg-accent-bg px-5 text-sm font-bold text-on-accent">
        {s.cta} <ArrowRight className="h-4 w-4" aria-hidden />
      </span>
    </Link>
  );
}

/** Market weather (left) and the Ant Mood Meter (right). */
export async function MarketHero({
  locale,
  intl,
  dict,
}: {
  locale: string;
  intl: string;
  dict: Dictionary;
}) {
  const h = dict.home2;
  const [weather, sentence, score] = await Promise.all([getPiece("marketWeather"), getContent("marketSentence"), getContent("moodScore")]);
  if (!weather)
    return (
      <Card className="p-6 sm:p-10">
        <NotReady dict={dict} />
      </Card>
    );
  const { trend, aboveMa200, monthsOnSide } = weather.value;
  const dateIso = weather.updatedAt;
  const trendLong = { up: dict.weather.upLong, side: dict.weather.sideLong, down: dict.weather.downLong }[trend];
  const date = new Date(`${weather.value.date}T00:00:00Z`).toLocaleDateString(intl, { month: "long", day: "numeric", timeZone: "UTC" });
  const steps = dict.mood.steps;
  const active = score === null ? 0 : Math.min(steps.length - 1, Math.floor(score / (100 / steps.length)));

  return (
    <Card className="flex flex-wrap">
      <div className="flex min-w-0 flex-[3_1_520px] flex-col gap-4 p-5 sm:gap-6 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-accent">{fmt(h.weatherDate, { date })}</span>
          <DataAge iso={dateIso} intl={intl} dict={dict} />
        </div>
        <div className="flex items-center gap-4 sm:gap-6">
          <WeatherGlyph trend={trend} className="h-16 w-16 sm:h-28 sm:w-28" />
          <div className="space-y-1 sm:space-y-4">
            <p className="text-5xl font-black leading-none tracking-tighter sm:text-[88px]">{dict.weather[trend]}</p>
            <p className="text-base font-medium text-muted sm:text-lg">
              <Swap easy={dict.weather.easyLong[trend]} adv={trendLong} />
            </p>
          </div>
        </div>
        <p className="text-lg font-medium leading-relaxed sm:text-[22px]">{sentence?.date === weather.value.date ? sentence.text : dict.common.notReady}</p>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <p className="text-sm text-faint easy:hidden sm:text-[15px]">
            {h.basis}: {fmt(aboveMa200 ? dict.labels.marketAbove : dict.labels.marketBelow, { n: monthsOnSide })}
          </p>
          <Link href={`/${locale}/weather`} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold hover:text-muted sm:text-[15px]">
            {fmt(h.whyWeather, { weather: dict.weather[trend] })} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
      <div className="flex min-w-0 flex-[2_1_320px] flex-col gap-3 border-t border-border p-5 sm:gap-5 sm:p-10 md:border-l md:border-t-0">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-bold">{dict.mood.title}</h2>
          {IS_SAMPLE && <span className="text-xs text-faint">{dict.common.sample}</span>}
        </div>
        {score === null ? (
          <NotReady dict={dict} />
        ) : (
          <>
            <div className="flex items-baseline gap-3">
              <span className="num text-5xl font-bold leading-none easy:hidden sm:text-7xl">{score}</span>
              <span className="text-xl font-bold easy:text-2xl sm:text-2xl easy:sm:text-4xl">{steps[active]}</span>
            </div>
            <StepScale steps={steps} active={active} marker={score} label={`${score}/100 ${steps[active]}`} />
          </>
        )}
        <p className="text-sm leading-relaxed text-faint">
          <Swap easy={dict.mood.easyAbout} adv={dict.mood.about} />
        </p>
      </div>
    </Card>
  );
}

/** Three index tiles: S&P 500, Nasdaq and Dow. */
export async function IndexRow({ locale, intl, dict }: { locale: string; intl: string; dict: Dictionary }) {
  const items = (await getContent("indices"))?.filter((i) => (HOME_INDEX_KEYS as readonly string[]).includes(i.key));
  return (
    <section className="space-y-1 sm:space-y-3" aria-label={dict.home2.indicesTitle}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-faint">
        <span>{dict.home2.indicesTitle}</span>
        <Link href={`/${locale}/numbers`} className="inline-flex min-h-11 items-center font-bold text-foreground hover:text-muted">
          {dict.home2.indicesMore}
        </Link>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {items?.map((i) => (
          <div key={i.key} className="space-y-1 rounded-2xl border border-border bg-panel px-4 py-3">
            <div className="truncate text-xs text-faint">{dict.labels.indices[i.key]}</div>
            <div className="num text-base font-semibold sm:text-lg">{fmtNum(i.value, intl)}</div>
            <div className="text-sm">
              <Change pct={i.changePct} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
