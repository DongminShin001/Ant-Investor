import type { Metadata } from "next";
import { Page, PageTitle } from "@/components/ui";
import { fmt, LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { fmtDay } from "@/lib/format";
import { OWNER, TERMS_UPDATED } from "@/lib/owner";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/terms", title: dict.terms.title, description: dict.terms.intro });
}

export default async function TermsPage() {
  const { locale, dict } = await getI18n();
  const t = dict.terms;
  const facts = { owner: OWNER.name, state: OWNER.state[locale], email: OWNER.email };
  return (
    <Page narrow>
      <PageTitle title={t.title} intro={t.intro} />
      <div className="space-y-7 rounded-3xl border border-border bg-panel p-6 sm:p-8">
        <p className="text-sm font-bold">{fmt(t.updated, { date: fmtDay(TERMS_UPDATED, LOCALE_META[locale].intl) })}</p>
        {t.sections.map((s) => (
          <section key={s.h} className="space-y-2">
            <h2 className="text-lg font-bold">{s.h}</h2>
            {s.p.map((p) => (
              <p key={p} className="break-words text-[15px] leading-relaxed text-muted">
                {fmt(p, facts)}
              </p>
            ))}
          </section>
        ))}
      </div>
    </Page>
  );
}
