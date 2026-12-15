import { WEATHER_ICON } from "@/components/Badges";
import { Movers } from "@/components/home/Movers";
import { CalendarPanel, MacroPanel, MoodMeter, ProTeaser, TodaysWord } from "@/components/SidePanels";
import { UpdatedAgo } from "@/components/UpdatedAgo";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import type { MoveKind, Trend } from "@/lib/analysis";
import { getSampleCards, SAMPLE_MARKET_TREND, SAMPLE_UPDATED_AT } from "@/lib/sample-data";

export default async function TodayPage() {
  const { locale, dict } = await getI18n();
  const intl = LOCALE_META[locale].intl;
  const trend = SAMPLE_MARKET_TREND;
  const trendLong: Record<Trend, string> = { up: dict.weather.upLong, side: dict.weather.sideLong, down: dict.weather.downLong };
  const kinds = Object.fromEntries(
    Object.entries(dict.diag.kinds).map(([k, v]) => [k, v.label]),
  ) as Record<MoveKind, string>;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6">
      <h1 className="mb-5 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{dict.brand.slogan}</h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          {/* Market weather + one sentence */}
          <section className="grid gap-3 sm:grid-cols-[220px_1fr]">
            <div className="flex flex-col justify-between rounded-xl border border-border bg-gradient-to-br from-panel-2 to-panel p-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-accent">{dict.home.marketWeather}</span>
              <div className="mt-3 flex items-center gap-3">
                <span aria-hidden className="text-5xl">{WEATHER_ICON[trend]}</span>
                <div>
                  <div className="text-lg font-bold">{dict.weather[trend]}</div>
                  <div className="text-xs text-muted">{trendLong[trend]}</div>
                </div>
              </div>
              <p className="mt-3 text-xs text-muted">{dict.sample.marketWeather}</p>
            </div>
            <div className="rounded-xl border border-border bg-panel p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-accent">{dict.home.marketSentence}</span>
                <UpdatedAgo iso={SAMPLE_UPDATED_AT} intl={intl} />
              </div>
              <p className="mt-2 text-lg font-medium leading-snug">{dict.sample.marketSentence}</p>
              <h2 className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted">{dict.home.weekTitle}</h2>
              <ol className="mt-2 space-y-1.5 text-sm">
                {dict.sample.week.map((line, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="num text-accent">{i + 1}</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <Movers
            stocks={getSampleCards(dict)}
            locale={locale}
            intl={intl}
            title={dict.home.moversTitle}
            hint={dict.home.moversHint}
            modeLabels={{ easy: dict.common.easy, advanced: dict.common.advanced, viewMode: dict.common.viewMode }}
            cardLabels={{ kinds, weather: { up: dict.weather.up, side: dict.weather.side, down: dict.weather.down } }}
          />
          <p className="text-xs text-faint">{dict.common.notAdvice}</p>
        </div>

        <aside className="space-y-4">
          <MoodMeter dict={dict} />
          <MacroPanel dict={dict} />
          <CalendarPanel dict={dict} intl={intl} />
          <TodaysWord dict={dict} locale={locale} />
          <ProTeaser dict={dict} />
        </aside>
      </div>
    </div>
  );
}
