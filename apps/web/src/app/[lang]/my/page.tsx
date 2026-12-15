import type { Metadata } from "next";
import { MyIndexApp } from "@/components/my-index/MyIndexApp";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import type { MoveKind } from "@/lib/analysis";
import { getSampleCards, getSampleIndexData } from "@/lib/sample-data";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.myIndex.title };
}

export default async function MyIndexPage() {
  const { locale, dict } = await getI18n();
  const kinds = Object.fromEntries(Object.entries(dict.diag.kinds).map(([k, v]) => [k, v.label])) as Record<MoveKind, string>;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <h1 className="text-2xl font-extrabold tracking-tight">{dict.myIndex.title}</h1>
      <p className="mb-5 mt-1 text-sm leading-relaxed text-muted">{dict.myIndex.intro}</p>
      <MyIndexApp
        data={getSampleIndexData()}
        cards={getSampleCards(dict)}
        locale={locale}
        intl={LOCALE_META[locale].intl}
        labels={{ t: dict.myIndex, valueLabels: dict.value.labels, kinds }}
      />
    </div>
  );
}
