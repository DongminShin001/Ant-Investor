import type { Metadata } from "next";
import { AntQuiz } from "@/components/play/AntQuiz";
import { Page } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/play/ant", title: dict.play.ant.title, description: dict.play.ant.card });
}

export default async function AntQuizPage() {
  const { locale, dict } = await getI18n();
  return (
    <Page narrow>
      <AntQuiz locale={locale} t={dict.play.ant} quiz={dict.play.quiz} result={dict.play.result} />
      <p className="text-sm text-faint">{dict.play.note}</p>
    </Page>
  );
}
