import type { Metadata } from "next";
import { DiaryApp } from "@/components/diary/DiaryApp";
import type { MarketFacts } from "@/components/diary/EntryForm";
import { Page, PageTitle } from "@/components/ui";
import { getContent } from "@/content";
import { IS_SAMPLE } from "@/content/mode";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.me.diary.title };
}

export default async function DiaryPage() {
  const { locale, dict } = await getI18n();
  const [tickers, moves, why, market] = await Promise.all([
    getContent("tickers"),
    getContent("stockMoveType"),
    getContent("stockWhy"),
    getContent("marketSentence"),
  ]);
  const facts: MarketFacts = {
    sample: IS_SAMPLE,
    market: market && { day: market.date, text: market.text },
    stocks: Object.fromEntries(
      (tickers ?? []).flatMap(({ ticker, name }) => {
        const move = moves?.[ticker]?.[0];
        if (!move) return [];
        const words = why?.[ticker]?.find((w) => w.time === move.time);
        return [[ticker, { name, day: move.time, changePct: move.changePct, why: words?.easy ?? null }]];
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
