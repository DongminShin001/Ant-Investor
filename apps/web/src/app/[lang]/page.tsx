import { MarketHero, IndexRow, StormBanner } from "@/components/home/MarketHero";
import { MoverList } from "@/components/home/MoverList";
import { MyIndexTeaser } from "@/components/home/MyIndexTeaser";
import { WhyCard } from "@/components/play/WhyCard";
import { WeekCards } from "@/components/home/WeekCards";
import { CalendarPanel, MacroPanel, ProCard, TodaysWord } from "@/components/SidePanels";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import type { Trend } from "@/lib/analysis";
import { SAMPLE_STORM_DAY } from "@/lib/market-sample";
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

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 pb-16 pt-8 sm:px-8 sm:pt-12">
      {/* On big-move days the home page leads with what happened (no separate tab). */}
      {SAMPLE_STORM_DAY && <StormBanner locale={locale} intl={intl} dict={dict} />}

      <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-[40px]">{dict.brand.slogan}</h1>

      <MarketHero trend={trend} dateIso={SAMPLE_UPDATED_AT} locale={locale} intl={intl} dict={dict} />

      <IndexRow locale={locale} intl={intl} dict={dict} />

      <WhyCard locale={locale} t={dict.play.why} start={dict.play.start} />

      <div className="flex flex-wrap items-start gap-8">
        <div className="min-w-0 flex-[999_1_600px] space-y-8">
          <WeekCards dict={dict} locale={locale} />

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

          <MoverList stocks={getSampleCards(dict)} dict={dict} locale={locale} intl={intl} />
        </div>

        <aside className="min-w-0 flex-[1_1_320px] space-y-4" aria-label={dict.home.dashboardTitle}>
          <MacroPanel dict={dict} locale={locale} />
          <CalendarPanel dict={dict} intl={intl} locale={locale} />
          <TodaysWord dict={dict} locale={locale} />
          <ProCard dict={dict} locale={locale} />
        </aside>
      </div>
    </div>
  );
}
