import type { Metadata } from "next";
import { AccountApp } from "@/components/account/AccountApp";
import { Page, PageTitle } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";
import { TERMS_READY } from "@/lib/terms";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/account", title: dict.me.account.title, description: dict.meta.description, index: false });
}

export default async function AccountPage() {
  const { locale, dict } = await getI18n();
  return (
    <Page narrow>
      <PageTitle title={dict.me.account.title} />
      <AccountApp locale={locale} t={dict.me.account} terms={TERMS_READY ? dict.terms.link : null} />
    </Page>
  );
}
