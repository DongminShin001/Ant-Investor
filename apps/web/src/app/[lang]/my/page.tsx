import type { Metadata } from "next";
import { MyIndexApp } from "@/components/my-index/MyIndexApp";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import type { MoveKind } from "@/lib/analysis";
import { SAMPLE_FX_CHANGE_PCT } from "@/lib/market-sample";
import { getSampleCards, getSampleIndexData } from "@/lib/sample-data";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.myIndex.title };
}

export default async function MyIndexPage() {
  const { locale, dict } = await getI18n();
  const kinds = Object.fromEntries(Object.entries(dict.diag.kinds).map(([k, v]) => [k, v.label])) as Record<MoveKind, string>;
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-16 pt-8 sm:px-8 sm:pt-12">
      <div className="space-y-2.5">
        <h1 className="text-3xl font-black tracking-tight sm:text-[44px]">{dict.nav.myIndex}</h1>
        <p className="text-base leading-relaxed text-muted sm:text-lg">{dict.myIndex.intro}</p>
      </div>
      <MyIndexApp
        data={getSampleIndexData()}
        cards={getSampleCards(dict)}
        locale={locale}
        intl={LOCALE_META[locale].intl}
        labels={{
          t: dict.myIndex,
          valueLabels: dict.value.labels,
          kinds,
          ms: dict.myStocks,
          journal: dict.journal,
          weather: dict.weather,
          showWon: locale === "ko",
          fxPct: SAMPLE_FX_CHANGE_PCT,
        }}
      />
    </div>
  );
}
