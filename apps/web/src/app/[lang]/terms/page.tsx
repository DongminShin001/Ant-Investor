import type { Metadata } from "next";
import { Page, PageTitle } from "@/components/ui";
import { fmt, LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";
import { fmtDay } from "@/lib/format";
import { TERMS, TERMS_READY } from "@/lib/terms";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/terms", title: dict.terms.title, description: dict.terms.intro, index: TERMS_READY });
}

export default async function TermsPage() {
  const { locale, dict } = await getI18n();
  const t = dict.terms;
  const blanks = {
    owner: TERMS.owner || t.blanks.owner,
    state: TERMS.state || t.blanks.state,
    email: TERMS.email || t.blanks.email,
  };
  return (
    <Page narrow>
      <PageTitle title={t.title} intro={t.intro} />
      {!TERMS_READY && (
        <div className="space-y-1 rounded-3xl border border-current p-5 text-alert">
          <p className="font-bold">{t.draftTitle}</p>
          <p className="text-[15px] leading-relaxed">{t.draftBody}</p>
        </div>
      )}
      <div className="space-y-7 rounded-3xl border border-border bg-panel p-6 sm:p-8">
        {t.sections.map((s) => (
          <section key={s.h} className="space-y-2">
            <h2 className="text-lg font-bold">{s.h}</h2>
            {s.p.map((p) => (
              <p key={p} className="break-words text-[15px] leading-relaxed text-muted">
                {fmt(p, blanks)}
              </p>
            ))}
          </section>
        ))}
        {TERMS_READY && TERMS.effective && (
          <p className="text-xs text-faint">{fmt(t.effective, { date: fmtDay(TERMS.effective, LOCALE_META[locale].intl) })}</p>
        )}
      </div>
    </Page>
  );
}
