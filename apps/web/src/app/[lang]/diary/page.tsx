import type { Metadata } from "next";
import { DiaryApp } from "@/components/diary/DiaryApp";
import type { MarketFacts } from "@/components/diary/EntryForm";
import { Page, PageTitle } from "@/components/ui";
import { getContent } from "@/content";
import { IS_SAMPLE } from "@/content/mode";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/diary", title: dict.me.diary.title, description: dict.me.diary.intro, index: false });
}

export default async function DiaryPage() {
  const { locale, dict } = await getI18n();
  const [tickers, moves, why, news, marketSentence, marketNews] = await Promise.all([
    getContent("tickers"),
    getContent("stockMoveType"),
    getContent("stockWhy"),
    getContent("stockNews"),
    getContent("marketSentence"),
    getContent("marketNews"),
  ]);
  // Without a price licence there are no moves and no reasons for them, only what the news said.
  const market = marketSentence ?? marketNews;
  const facts: MarketFacts = {
    sample: IS_SAMPLE,
    market: market && { day: market.date, text: market.text },
    stocks: Object.fromEntries(
      (tickers ?? []).map(({ ticker }) => {
        const move = moves?.[ticker]?.[0];
        const texts = why?.[ticker] ?? news?.[ticker];
        const day = move?.time ?? texts?.[0]?.time ?? null;
        // A stock that was last in the news a while ago has nothing to say about today.
        if (!move && day && market && day < market.date) return [ticker, { day: null, changePct: null, why: null }];
        const words = texts?.find((w) => w.time === day);
        return [ticker, { day, changePct: move?.changePct ?? null, why: words?.easy ?? null }];
      }),
    ),
  };
  return (
    <Page narrow>
      <PageTitle title={dict.me.diary.title} intro={dict.me.diary.intro} />
      <DiaryApp t={dict.me.diary} intl={LOCALE_META[locale].intl} facts={facts} />
    </Page>
  );
}
