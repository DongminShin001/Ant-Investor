import type { Metadata } from "next";
import { Glossary } from "@/components/learn/Glossary";
import { Page, PageTitle } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/learn", title: dict.seo.learn, description: dict.learn.intro });
}

export default async function LearnPage() {
  const { dict } = await getI18n();
  const terms = Object.entries(dict.learn.terms).map(([key, t]) => ({ key, ...t }));
  return (
    <Page>
      <PageTitle title={dict.learn.title} intro={dict.learn.intro} />
      <Glossary terms={terms} labels={{ search: dict.learn.searchPlaceholder, noMatch: dict.learn.noMatch, tip: dict.learn.tip }} />
    </Page>
  );
}
