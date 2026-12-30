import type { Metadata } from "next";
import { Suspense } from "react";
import { Invite } from "@/components/streak/Invite";
import { Page, PageTitle } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/invite", title: dict.me.invite.title, description: dict.me.invite.body, index: false });
}

export default async function InvitePage() {
  const { locale, dict } = await getI18n();
  return (
    <Page narrow>
      <PageTitle title={dict.me.invite.title} />
      <Suspense>
        <Invite locale={locale} t={dict.me.invite} closed={dict.me.account.closed} />
      </Suspense>
    </Page>
  );
}
