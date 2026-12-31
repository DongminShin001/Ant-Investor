import { WhyCard } from "@/components/play/WhyCard";
import { ArrowRight, ListChecks, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Page, PageTitle } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/play", title: dict.play.title, description: dict.play.intro });
}

export default async function PlayPage() {
  const { locale, dict } = await getI18n();
  const p = dict.play;
  const games = [
    { href: `/${locale}/play/ant`, icon: ListChecks, title: p.ant.title, body: p.ant.card },
    { href: `/${locale}/play/type`, icon: Sparkles, title: p.type.title, body: p.type.card },
  ];
  return (
    <Page>
      <PageTitle title={p.title} intro={p.intro} />
      <WhyCard locale={locale} t={p.why} start={p.start} />
      <div className="grid gap-4 md:grid-cols-2">
        {games.map(({ href, icon: Icon, title, body }) => (
          <Link key={href} href={href} className="flex flex-col gap-4 rounded-3xl border border-border bg-panel p-6 hover:border-foreground sm:p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-accent-bg">
              <Icon className="h-6 w-6" aria-hidden />
            </span>
            <span className="flex-1 space-y-1.5">
              <span className="block text-xl font-black sm:text-2xl">{title}</span>
              <span className="block leading-relaxed text-muted">{body}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-bold">
              {p.start} <ArrowRight className="h-4 w-4" aria-hidden />
            </span>
          </Link>
        ))}
      </div>
      <section className="max-w-3xl space-y-2 rounded-3xl bg-cream p-6">
        <h2 className="font-black">{p.whyAntTitle}</h2>
        <p className="leading-relaxed text-muted">{p.whyAntBody}</p>
      </section>
      <p className="text-sm text-faint">{p.note}</p>
    </Page>
  );
}
