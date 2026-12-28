import type { Metadata } from "next";
import { RecapApp } from "@/components/recap/RecapApp";
import { Page, PageTitle } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.me.recap.title };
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
