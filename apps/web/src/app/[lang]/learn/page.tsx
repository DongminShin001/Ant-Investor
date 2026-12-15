import type { Metadata } from "next";
import { getI18n } from "@/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.learn.title };
}

export default async function LearnPage() {
  const { dict } = await getI18n();
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <h1 className="text-2xl font-extrabold tracking-tight">{dict.learn.title}</h1>
      <p className="mt-1 text-sm text-muted">{dict.learn.intro}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {Object.entries(dict.learn.terms).map(([key, t]) => (
          <article key={key} id={key} className="scroll-mt-28 rounded-2xl border border-border bg-panel p-5 shadow-card">
            <h2 className="font-bold">{t.term}</h2>
            <p className="mt-1 text-sm">{t.short}</p>
            <p className="mt-3 rounded-xl bg-panel-2 p-3 text-sm text-muted">
              <span className="font-semibold text-accent">{dict.learn.tip}: </span>
              {t.tip}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
