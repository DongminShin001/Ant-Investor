import { HomeTitle } from "@/components/home/HomeTitle";
import { MarketHero, IndexRow, StormBanner } from "@/components/home/MarketHero";
import { MoverList } from "@/components/home/MoverList";
import { MyIndexTeaser } from "@/components/home/MyIndexTeaser";
import { JsonLd } from "@/components/JsonLd";
import { PastCard } from "@/components/past/PastCard";
import { WhyCard } from "@/components/play/WhyCard";
import { WeekCards } from "@/components/home/WeekCards";
import { CalendarPanel, MacroPanel, ProCard, TodaysWord } from "@/components/SidePanels";
import { MoreLink } from "@/components/ui";
import { NewsHome } from "@/components/news/NewsHome";
import { getContent } from "@/content";
import { SHOW_PRICES } from "@/content/mode";
import { getIndexData, getStockCards, type IndexData } from "@/content/stocks";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";
import { siteUrl } from "@/lib/site";
import type { Metadata } from "next";

/** Only the last year (+1 day) is needed for the home index card. */
function lastYear(data: IndexData) {
  const from = data.days.length - 253;
  return {
    days: data.days.slice(from),
    benchmark: data.benchmark.slice(from),
    stocks: data.stocks.map((s) => ({ ...s, closes: s.closes.slice(from) })),
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  const about = SHOW_PRICES ? dict.seo.homePrices : dict.seo.homeNews;
  const meta = await pageMeta({ path: "", description: SHOW_PRICES ? dict.meta.description : dict.news.description });
  return { ...meta, title: { absolute: `${dict.meta.title} · ${about}` } };
}

export default async function TodayPage() {
  const { locale, dict } = await getI18n();
  // Tells search engines the site's name, so results show it instead of the address.
  const site = <JsonLd data={{ "@type": "WebSite", name: dict.meta.title, url: `${siteUrl()}/${locale}`, inLanguage: locale }} />;
  if (!SHOW_PRICES)
    return (
      <>
        {site}
        <NewsHome />
      </>
    );
  const intl = LOCALE_META[locale].intl;
  const [bigMove, indexData, cards] = await Promise.all([getContent("bigMove"), getIndexData(), getStockCards(dict)]);

  return (
    <div className="mx-auto w-full max-w-wide space-y-6 px-4 pb-16 pt-5 sm:space-y-8 sm:px-8 sm:pt-12 xl:px-10">
      {site}
      {/* On big-move days the home page leads with what happened (no separate tab). */}
      {bigMove?.active && <StormBanner storm={bigMove} locale={locale} intl={intl} dict={dict} />}

      <HomeTitle dict={dict} />

      <MarketHero locale={locale} intl={intl} dict={dict} />

      <IndexRow locale={locale} intl={intl} dict={dict} />

      <div className="flex flex-wrap items-start gap-6 sm:gap-8">
        <div className="min-w-0 flex-[999_1_600px] space-y-6 sm:space-y-8">
          <WeekCards dict={dict} locale={locale} />
          <PastCard topic="wars" compact locale={locale} dict={dict} action={<MoreLink href={`/${locale}/then-vs-now`}>{dict.past.more}</MoreLink>} />

          <MoverList stocks={cards} dict={dict} locale={locale} intl={intl} />

          <WhyCard compact locale={locale} t={dict.play.why} start={dict.play.start} />

          {indexData && (
            <MyIndexTeaser
              data={lastYear(indexData)}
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
          )}
        </div>

        <aside className="min-w-0 flex-[1_1_320px] space-y-3 xl:flex-[1_1_380px] md:space-y-4" aria-label={dict.home.dashboardTitle}>
          <MacroPanel dict={dict} locale={locale} />
          <CalendarPanel dict={dict} intl={intl} locale={locale} />
          <TodaysWord dict={dict} locale={locale} />
          <ProCard dict={dict} locale={locale} />
        </aside>
      </div>
    </div>
  );
}
