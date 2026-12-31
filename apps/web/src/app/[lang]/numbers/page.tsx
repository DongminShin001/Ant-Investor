import type { Metadata } from "next";
import { NotReady } from "@/components/ContentStatus";
import { NumbersTable } from "@/components/numbers/NumbersTable";
import { Page, PageTitle } from "@/components/ui";
import { getContent, getPiece } from "@/content";
import { IS_SAMPLE, SHOW_PRICES } from "@/content/mode";
import { fmt, LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";
import { Change } from "@/components/Change";
import { fmtNum } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/numbers", title: dict.numbers.title, description: dict.seo.numbers });
}

export default async function NumbersPage() {
  const { locale, dict } = await getI18n();
  const intl = LOCALE_META[locale].intl;
  const n = dict.numbers;
  const [indices, numbers, notes] = await Promise.all([getContent("indices"), getPiece("numbers"), getContent("numberNotes")]);
  return (
    <Page>
      <PageTitle title={n.title} intro={n.intro} />

      {/* Every index (the home page shows only three). */}
      {SHOW_PRICES && <section className="space-y-3" aria-label={dict.home2.indicesTitle}>
        <p className="text-sm text-faint">{dict.home2.indicesTitle}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {indices?.map((i) => (
            <div key={i.key} className="space-y-1 rounded-2xl border border-border bg-panel px-4 py-3">
              <div className="text-xs text-faint">{dict.labels.indices[i.key]}</div>
              <div className="num font-semibold">{fmtNum(i.value, intl)}</div>
              <div className="text-sm">
                <Change pct={i.changePct} />
              </div>
            </div>
          ))}
        </div>
      </section>}

      {!numbers ? (
        <NotReady dict={dict} />
      ) : (
        <NumbersTable
          numbers={numbers.value}
          locale={locale}
          intl={intl}
          labels={{
            categories: n.categories,
            cols: n.cols,
            pinnedCount: n.pinnedCount,
            pin: n.pin,
            unpin: n.unpin,
            full: n.full,
            daily: n.daily,
            ny: dict.time.ny,
            names: dict.labels.numbers,
            notes: { ...dict.labels.numberNotes, ...notes },
          }}
        />
      )}
      <p className="text-xs text-faint">
        {IS_SAMPLE ? `${dict.common.sample} · ` : numbers && `${fmt(dict.events.retrieved, { date: new Date(numbers.updatedAt).toLocaleDateString(intl, { month: "long", day: "numeric", timeZone: "America/New_York" }) })} `}
        {dict.time.note}
      </p>
    </Page>
  );
}
