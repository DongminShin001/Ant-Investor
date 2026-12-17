"use client";

import { Search } from "lucide-react";
import { useState } from "react";

export interface Term {
  key: string;
  term: string;
  short: string;
  tip: string;
}

/** Ant school: word chips to jump, a search box, and one card per word. */
export function Glossary({ terms, labels }: { terms: Term[]; labels: { search: string; noMatch: string; tip: string } }) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const shown = query ? terms.filter((t) => `${t.term} ${t.short}`.toLowerCase().includes(query)) : terms;

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-3xl border border-border bg-panel p-6">
        <label className="flex min-h-12 items-center gap-2 rounded-full border border-border px-4 focus-within:border-foreground">
          <Search className="h-4 w-4 text-faint" aria-hidden />
          <span className="sr-only">{labels.search}</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={labels.search}
            className="h-11 w-full bg-transparent text-[15px] outline-none placeholder:text-faint"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {terms.map((t) => (
            <a key={t.key} href={`#${t.key}`} className="inline-flex min-h-10 items-center rounded-full bg-panel-2 px-4 text-[15px] font-medium hover:bg-soft">
              {t.term}
            </a>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="text-muted">{labels.noMatch}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {shown.map((t) => (
            <article key={t.key} id={t.key} className="scroll-mt-32 space-y-3 rounded-3xl border border-border bg-panel p-6">
              <h2 className="text-xl font-black">{t.term}</h2>
              <p className="text-[15px] leading-relaxed">{t.short}</p>
              <p className="rounded-2xl bg-cream p-4 text-sm leading-relaxed text-muted">
                <span className="font-bold text-on-soft">{labels.tip}: </span>
                {t.tip}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
