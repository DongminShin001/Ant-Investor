import type { Metadata } from "next";
import { Page, PageTitle } from "@/components/ui";
import { fmt } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { OWNER } from "@/lib/owner";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/privacy", title: dict.me.privacy.title, description: dict.me.privacy.intro });
}

/** Must match what the code really does: update it together with the database or a new provider. */
export default async function PrivacyPage() {
  const { dict } = await getI18n();
  const t = dict.me.privacy;
  return (
    <Page narrow>
      <PageTitle title={t.title} intro={t.intro} />
      <div className="space-y-7 rounded-3xl border border-border bg-panel p-6 sm:p-8">
        {t.sections.map((s) => (
          <section key={s.h} className="space-y-2">
            <h2 className="text-lg font-bold">{s.h}</h2>
            {s.p.map((p) => (
              <p key={p} className="text-[15px] leading-relaxed text-muted">
                {p}
              </p>
            ))}
          </section>
        ))}
        <p className="text-[15px]">{fmt(t.contact, { owner: OWNER.name, email: OWNER.email })}</p>
        <p className="text-xs text-faint">{t.updated}</p>
      </div>
    </Page>
  );
}
