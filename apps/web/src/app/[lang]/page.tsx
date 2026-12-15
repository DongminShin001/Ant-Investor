import { WEATHER_ICON } from "@/components/Badges";
import { MoverList } from "@/components/home/MoverList";
import { MyIndexTeaser } from "@/components/home/MyIndexTeaser";
import { CalendarPanel, MacroPanel, MoodMeter, TodaysWord } from "@/components/SidePanels";
import { UpdatedAgo } from "@/components/UpdatedAgo";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import type { Trend } from "@/lib/analysis";
import { getSampleCards, getSampleIndexData, SAMPLE_MARKET_TREND, SAMPLE_UPDATED_AT } from "@/lib/sample-data";

/** Only the last year (+1 day) is needed for the home index card. */
function lastYear(data: ReturnType<typeof getSampleIndexData>) {
  const from = data.days.length - 253;
  return {
    days: data.days.slice(from),
    benchmark: data.benchmark.slice(from),
    stocks: data.stocks.map((s) => ({ ...s, closes: s.closes.slice(from) })),
  };
}

export default async function TodayPage() {
  const { locale, dict } = await getI18n();
  const intl = LOCALE_META[locale].intl;
  const trend: Trend = SAMPLE_MARKET_TREND;
  const Weather = WEATHER_ICON[trend];
  const trendLong = { up: dict.weather.upLong, side: dict.weather.sideLong, down: dict.weather.downLong }[trend];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <h1 className="mb-5 text-2xl font-extrabold leading-tight tracking-tight sm:text-[28px]">{dict.brand.slogan}</h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          {/* 1. The market in one glance */}
          <section className="rounded-2xl border border-border bg-panel p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-muted">{dict.home.marketTitle}</h2>
              <UpdatedAgo iso={SAMPLE_UPDATED_AT} intl={intl} />
            </div>
            <div className="mt-3 flex items-start gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent-bg/15">
                <Weather className="h-8 w-8 text-accent" aria-hidden />
              </span>
              <div>
                <p className="text-lg font-bold leading-snug sm:text-xl">{dict.sample.marketSentence}</p>
                <p className="mt-1 text-sm text-muted">
                  <span className="font-semibold text-foreground">
                    {dict.weather[trend]} · {trendLong}.
                  </span>{" "}
                  {dict.sample.marketWeather}
                </p>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-panel-2 p-4">
              <h3 className="text-xs font-semibold text-muted">{dict.home.weekTitle}</h3>
              <ol className="mt-2 space-y-1.5 text-sm">
                {dict.sample.week.map((line, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="num mt-0.5 text-xs font-bold text-accent">{i + 1}</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* 2. My index */}
          <MyIndexTeaser
            data={lastYear(getSampleIndexData())}
            locale={locale}
            intl={intl}
            labels={{
              ctaTitle: dict.home.indexCta.title,
              ctaBody: dict.home.indexCta.body,
              ctaButton: dict.home.indexCta.button,
              title: dict.home.indexMini.title,
              vsMarket: dict.home.indexMini.vsMarket,
              open: dict.home.indexMini.open,
            }}
          />

          {/* 3. Why things moved */}
          <MoverList stocks={getSampleCards(dict)} dict={dict} locale={locale} intl={intl} />
          <p className="px-1 text-xs text-faint">{dict.common.notAdvice}</p>
        </div>

        {/* 4. Dashboard */}
        <aside className="space-y-4" aria-label={dict.home.dashboardTitle}>
          <h2 className="text-sm font-semibold text-muted lg:hidden">{dict.home.dashboardTitle}</h2>
          <MoodMeter dict={dict} />
          <MacroPanel dict={dict} />
          <CalendarPanel dict={dict} intl={intl} />
          <TodaysWord dict={dict} locale={locale} />
        </aside>
      </div>
    </div>
  );
}
