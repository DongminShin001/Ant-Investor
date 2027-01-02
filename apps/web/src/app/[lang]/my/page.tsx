import type { Metadata } from "next";
import { Page, PageTitle } from "@/components/ui";
import { NotReady } from "@/components/ContentStatus";
import { MyLinks } from "@/components/account/MyLinks";
import { MyIndexApp } from "@/components/my-index/MyIndexApp";
import { MyStocksNews } from "@/components/news/MyStocksNews";
import { SHOW_PRICES } from "@/content/mode";
import { getNewsCards } from "@/content/news";
import { getIndexData, getStockCards } from "@/content/stocks";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/my", title: dict.myIndex.title, description: dict.meta.description, index: false });
}

export default async function MyIndexPage() {
  const { locale, dict } = await getI18n();
  if (!SHOW_PRICES) {
    const cards = await getNewsCards(locale);
    const t = dict.news;
    return (
      <Page>
        <PageTitle title={dict.nav.myIndex} intro={t.my.intro} />
        <MyLinks locale={locale} t={dict.me.links} />
        {cards.length === 0 ? (
          <NotReady dict={dict} />
        ) : (
          <MyStocksNews
            cards={cards}
            locale={locale}
            intl={LOCALE_META[locale].intl}
            labels={{ my: { ...t.my, pick: dict.myIndex.pick, remove: dict.myIndex.remove }, none: t.none, notReady: dict.common.notReady, basis: t.basis, journal: dict.journal }}
          />
        )}
      </Page>
    );
  }
  const [data, cards] = await Promise.all([getIndexData(), getStockCards(dict)]);
  return (
    <div className="mx-auto w-full max-w-wide space-y-6 px-4 pb-16 pt-8 sm:px-8 sm:pt-12 xl:px-10">
      <div className="space-y-2.5">
        <h1 className="text-3xl font-black tracking-tight sm:text-[44px]">{dict.nav.myIndex}</h1>
        <p className="text-base leading-relaxed text-muted sm:text-lg">{dict.myIndex.intro}</p>
      </div>
      <MyLinks locale={locale} t={dict.me.links} />
      {!data ? (
        <NotReady dict={dict} />
      ) : (
        <MyIndexApp
          data={data}
          cards={cards}
          locale={locale}
          intl={LOCALE_META[locale].intl}
          labels={{
            t: dict.myIndex,
            valueLabels: dict.value.labels,
            kinds: dict.diag.kinds,
            ms: dict.myStocks,
            journal: dict.journal,
            weather: dict.weather,
          }}
        />
      )}
    </div>
  );
}
