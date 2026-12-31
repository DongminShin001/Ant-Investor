import type { Metadata } from "next";
import { Suspense } from "react";
import { WhyLoading, WhyToday } from "@/components/play/WhyPage";
import { Page } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";
import BANK from "@/content/why-quiz.json";

export function generateStaticParams() {
  return BANK.map((_, i) => ({ n: String(i + 1) }));
}

// Shared links point here, so a friend gets the same question even on a later day. Search engines
// get /play/why only: these 60 pages look alike, and future ones are still closed.
export async function generateMetadata({ params }: PageProps<"/[lang]/play/why/[n]">): Promise<Metadata> {
  const { n } = await params;
  const { dict } = await getI18n();
  return pageMeta({ path: `/play/why/${n}`, title: dict.play.why.title, description: dict.play.why.card, picture: "why", index: false });
}

export default async function WhyNumberPage({ params }: PageProps<"/[lang]/play/why/[n]">) {
  const { n } = await params;
  const { dict } = await getI18n();
  return (
    <Page narrow>
      <Suspense fallback={<WhyLoading />}>
        <WhyToday n={n} />
      </Suspense>
      <p className="text-sm leading-relaxed text-faint">{dict.play.why.note}</p>
    </Page>
  );
}
