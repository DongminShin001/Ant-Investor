import type { Metadata } from "next";
import { Suspense } from "react";
import { WhyLoading, WhyToday } from "@/components/play/WhyPage";
import { Page } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";
import { shareCard } from "@/lib/share-card";
import BANK from "@/content/why-quiz.json";

export function generateStaticParams() {
  return BANK.map((_, i) => ({ n: String(i + 1) }));
}

// Shared links point here, so a friend gets the same question even on a later day.
export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getI18n();
  return shareCard("why", locale, dict.play.why.title, dict.play.why.card);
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
