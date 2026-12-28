import type { Metadata } from "next";
import { Suspense } from "react";
import { Unsubscribe } from "@/components/account/Unsubscribe";
import { Page, PageTitle } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.me.unsubscribe.title, robots: { index: false } };
}

export default async function UnsubscribePage() {
  const { locale, dict } = await getI18n();
  return (
    <Page narrow>
      <PageTitle title={dict.me.unsubscribe.title} />
      <Suspense>
        <Unsubscribe locale={locale} t={dict.me.unsubscribe} />
      </Suspense>
    </Page>
  );
}
