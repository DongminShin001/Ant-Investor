import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MatchView } from "@/components/play/MatchView";
import { AntGlyph } from "@/components/play/AntGlyph";
import { Page } from "@/components/ui";
import { fmt } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";
import { INVESTOR_TYPES, isInvestorType } from "@/lib/play";

export function generateStaticParams() {
  return INVESTOR_TYPES.map((code) => ({ code }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/play/match/[code]">): Promise<Metadata> {
  const { code } = await params;
  const { dict } = await getI18n();
  const m = dict.play.match;
  const title = isInvestorType(code) ? fmt(m.metaTitle, { name: dict.play.type.types[code].name }) : m.title;
  return pageMeta({ path: `/play/match/${code}`, title, description: m.card, picture: "match", index: false });
}

export default async function MatchPage({ params }: PageProps<"/[lang]/play/match/[code]">) {
  const { code } = await params;
  if (!isInvestorType(code)) notFound();
  const { locale, dict } = await getI18n();
  const { match: t, type } = dict.play;
  const friend = type.types[code];
  return (
    <Page narrow>
      <section className="flex items-start justify-between gap-4 rounded-3xl bg-ink p-6 text-on-ink sm:p-10">
        <h1>
          <span className="block text-sm font-bold text-ink-muted">{t.friendIs}</span>
          <span className="mt-2 block text-4xl font-black leading-tight tracking-tight text-accent-bg sm:text-6xl">{friend.name}</span>
          <span className="mt-3 block text-[17px] leading-relaxed text-ink-muted">{friend.line}</span>
        </h1>
        <AntGlyph className="h-14 w-14 shrink-0 text-accent-bg sm:h-24 sm:w-24" />
      </section>
      <Suspense>
        <MatchView
          friendCode={code}
          locale={locale}
          t={t}
          types={type.types}
          traits={type.traits}
          percent={dict.play.ant.percent}
          result={dict.play.result}
        />
      </Suspense>
      <p className="text-sm leading-relaxed text-faint">
        {t.note} {t.privacy}
      </p>
    </Page>
  );
}
