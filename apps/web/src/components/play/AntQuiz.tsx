"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { ANT_CHECKS, antLevel, antPercent, topHabits, type AntCheckId } from "@/lib/play";
import { saveAntAnswers, useAntAnswers } from "@/lib/play-store";
import { Card } from "../ui";
import { AntGlyph } from "./AntGlyph";
import { ResultActions } from "./ResultActions";

const COLONY = Array.from({ length: 10 }, (_, i) => i);

/** Checklist → "you are N% ant". */
export function AntQuiz({
  locale,
  t,
  result,
}: {
  locale: string;
  t: Dictionary["play"]["ant"];
  result: Dictionary["play"]["result"];
}) {
  const saved = useAntAnswers();
  const [checked, setChecked] = useState<AntCheckId[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);

  /** Swap between checklist and result, then start reading from the top of the new view. */
  const show = (answers: AntCheckId[] | null) => {
    flushSync(() => {
      saveAntAnswers(answers);
      setChecked([]);
    });
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  };

  if (!saved) {
    return (
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          show(checked);
        }}
      >
        <div className="space-y-2.5">
          <h1 ref={heading} tabIndex={-1} className="text-3xl font-black leading-tight tracking-tight outline-none sm:text-[44px]">
            {t.title}
          </h1>
          <p className="text-base leading-relaxed text-muted sm:text-lg">{t.intro}</p>
        </div>
        <fieldset className="space-y-2.5">
          <legend className="mb-3 font-bold">{t.legend}</legend>
          {ANT_CHECKS.map(({ id }) => (
            <label
              key={id}
              className="flex min-h-14 cursor-pointer items-center gap-4 rounded-2xl border border-border bg-panel px-5 py-3.5 leading-relaxed hover:border-foreground has-checked:border-foreground has-checked:bg-cream has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground"
            >
              <input
                type="checkbox"
                checked={checked.includes(id)}
                onChange={(e) => setChecked(e.target.checked ? [...checked, id] : checked.filter((c) => c !== id))}
                className="h-5 w-5 shrink-0 accent-foreground outline-none"
              />
              {t.checks[id].text}
            </label>
          ))}
        </fieldset>
        <button
          type="submit"
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-accent-bg text-[17px] font-bold text-on-accent"
        >
          {checked.length === 0 ? t.submitNone : fmt(t.submit, { n: checked.length })}
          <ArrowRight className="h-5 w-5" aria-hidden />
        </button>
      </form>
    );
  }

  const percent = antPercent(saved);
  const level = t.levels[antLevel(percent)];
  const habits = topHabits(saved);

  return (
    <div className="space-y-6">
      <section className="space-y-5 rounded-3xl bg-ink p-6 text-on-ink sm:p-10">
        <p className="text-sm font-bold text-ink-muted">{t.title}</p>
        <h1 ref={heading} tabIndex={-1} className="outline-none">
          <span className="block text-5xl font-black tracking-tight text-accent-bg sm:text-7xl">{fmt(t.percent, { n: percent })}</span>
          <span className="mt-3 block text-2xl font-black sm:text-3xl">{level.name}</span>
        </h1>
        <div className="grid max-w-md grid-cols-10 gap-1" aria-hidden>
          {COLONY.map((i) => (
            <AntGlyph key={i} className={`w-full ${i < Math.round(percent / 10) ? "text-accent-bg" : "text-ink-line"}`} />
          ))}
        </div>
        <p className="text-[17px] leading-relaxed text-ink-muted">{level.body}</p>
      </section>

      <ResultActions
        text={fmt(t.shareText, { n: percent, level: level.name })}
        onRetake={() => show(null)}
        labels={result}
      />

      {habits.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-black tracking-tight">{t.habitsTitle}</h2>
          {habits.map((id) => (
            <Card key={id} className="space-y-1.5 p-5">
              <h3 className="font-bold leading-relaxed">{t.checks[id].text}</h3>
              <p className="leading-relaxed text-muted">{t.checks[id].tip}</p>
            </Card>
          ))}
        </section>
      )}

      <div className="flex flex-wrap gap-x-6">
        <Link href={`/${locale}/play/type`} className="inline-flex min-h-11 items-center gap-1 font-bold">
          {t.next} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        <Link href={`/${locale}/learn`} className="inline-flex min-h-11 items-center gap-1 font-bold">
          {result.learn} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
