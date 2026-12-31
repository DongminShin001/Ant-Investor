import type { Metadata } from "next";
import { StatusBoard } from "@/components/status/StatusBoard";
import { Card, Page, PageTitle, SectionTitle } from "@/components/ui";
import { getContent } from "@/content";
import { IS_SAMPLE, SHOW_PRICES } from "@/content/mode";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

const NEEDS_PRICES: readonly string[] = ["prices", "market"];

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/status", title: dict.status.title, description: dict.status.intro });
}

const SOURCES = [
  { key: "prices", name: "Twelve Data", url: "https://twelvedata.com" },
  { key: "numbers", name: "BLS · US Treasury · Federal Reserve", url: "https://www.bls.gov/developers/" },
  { key: "mood", name: "Office of Financial Research", url: "https://www.financialresearch.gov/financial-stress-index/" },
  { key: "news", name: "GDELT Project", url: "https://www.gdeltproject.org/" },
  { key: "filings", name: "SEC EDGAR", url: "https://www.sec.gov/search-filings" },
] as const;

/** Public record of every update job: last update, what is broken now, and past problems. */
export default async function StatusPage() {
  const { locale, dict } = await getI18n();
  const s = SHOW_PRICES
    ? dict.status
    : { ...dict.status, schedule: dict.news.status.schedule, soonBody: dict.news.status.soonBody, jobs: { ...dict.status.jobs, why: dict.news.status.why } };
  // Sample mode has no jobs, and must not look as if it had.
  const status = IS_SAMPLE ? null : await getContent("dataStatus");
  const hidden = SHOW_PRICES ? [] : NEEDS_PRICES;
  return (
    <Page narrow>
      <PageTitle title={s.title} intro={s.intro} />
      <StatusBoard status={status} empty={IS_SAMPLE ? s.sample : s.waiting} labels={s} hidden={hidden} intl={LOCALE_META[locale].intl} />

      <section className="space-y-3">
        <SectionTitle title={s.soonTitle} />
        <p className="text-[15px] leading-relaxed text-muted">{s.soonBody}</p>
      </section>

      <section className="space-y-4">
        <SectionTitle title={s.sourcesTitle} />
        <Card className="divide-y divide-border px-6">
          {SOURCES.filter(({ key }) => !hidden.includes(key)).map(({ key, name, url }) => (
            <div key={key} className="space-y-1 py-4">
              <a href={url} className="inline-flex min-h-11 items-center font-bold underline underline-offset-2" target="_blank" rel="noopener noreferrer">
                {name}
              </a>
              <p className="text-[15px] leading-relaxed text-muted">{s.sources[key]}</p>
            </div>
          ))}
        </Card>
      </section>
    </Page>
  );
}
