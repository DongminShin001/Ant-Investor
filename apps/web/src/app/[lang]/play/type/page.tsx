import type { Metadata } from "next";
import { TypeQuiz } from "@/components/play/TypeQuiz";
import { Page } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/play/type", title: dict.play.type.title, description: dict.play.type.card });
}

export default async function TypeQuizPage() {
  const { locale, dict } = await getI18n();
  return (
    <Page narrow>
      <TypeQuiz
        locale={locale}
        t={dict.play.type}
        quiz={dict.play.quiz}
        result={dict.play.result}
        match={{ waiting: dict.play.match.waiting, privacy: dict.play.match.privacy }}
      />
      <p className="text-sm text-faint">{dict.play.note}</p>
    </Page>
  );
}
