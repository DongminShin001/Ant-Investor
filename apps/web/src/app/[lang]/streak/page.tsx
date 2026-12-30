import type { Metadata } from "next";
import { StreakApp } from "@/components/streak/StreakApp";
import { Page, PageTitle } from "@/components/ui";
import { getContent } from "@/content";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/streak", title: dict.me.streak.title, description: dict.me.streak.intro, index: false });
}

export default async function StreakPage() {
  const { locale, dict } = await getI18n();
  const moves = Object.entries((await getContent("stockMoveType")) ?? {});
  // Today's biggest move is the most interesting "why" to read; without prices, the daily question.
  const top = moves.sort(([, a], [, b]) => Math.abs(b[0]?.changePct ?? 0) - Math.abs(a[0]?.changePct ?? 0))[0]?.[0];
  return (
    <Page narrow>
      <PageTitle title={dict.me.streak.title} intro={dict.me.streak.intro} />
      <StreakApp locale={locale} intl={LOCALE_META[locale].intl} t={dict.me.streak} whyHref={top ? `/${locale}/stock/${top}` : `/${locale}/play/why`} />
    </Page>
  );
}
