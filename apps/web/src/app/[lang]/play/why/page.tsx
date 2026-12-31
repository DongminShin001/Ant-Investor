import type { Metadata } from "next";
import { Suspense } from "react";
import { WhyLoading, WhyToday } from "@/components/play/WhyPage";
import { Page } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/play/why", title: dict.play.why.title, description: dict.play.why.card, picture: "why" });
}

export default async function WhyTodayPage() {
  const { dict } = await getI18n();
  return (
    <Page narrow>
      <Suspense fallback={<WhyLoading />}>
        <WhyToday />
      </Suspense>
      <p className="text-sm leading-relaxed text-faint">{dict.play.why.note}</p>
    </Page>
  );
}
