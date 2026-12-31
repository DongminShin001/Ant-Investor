import type { Metadata } from "next";
import { RecapApp } from "@/components/recap/RecapApp";
import { Page, PageTitle } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/recap", title: dict.me.recap.title, description: dict.me.recap.intro, index: false });
}

export default async function RecapPage() {
  const { locale, dict } = await getI18n();
  return (
    <Page narrow>
      <PageTitle title={dict.me.recap.title} intro={dict.me.recap.intro} />
      <RecapApp locale={locale} brand={dict.meta.title} t={dict.me.recap} moods={dict.me.diary.moods} />
    </Page>
  );
}
