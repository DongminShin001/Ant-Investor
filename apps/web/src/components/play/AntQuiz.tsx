"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { ANT_CHECKS, antLevel, antPercent, topHabits } from "@/lib/play";
import { saveAntAnswers, useAntAnswers } from "@/lib/play-store";
import { Card } from "../ui";
import { AntGlyph } from "./AntGlyph";
import { QuestionScreen } from "./QuestionScreen";
import { ResultActions } from "./ResultActions";

const COLONY = Array.from({ length: 10 }, (_, i) => i);

/** Twelve habits, one per screen → "you are N% ant". */
export function AntQuiz({
  locale,
  t,
  quiz,
  result,
}: {
  locale: string;
  t: Dictionary["play"]["ant"];
  quiz: Dictionary["play"]["quiz"];
  result: Dictionary["play"]["result"];
}) {
  const saved = useAntAnswers();
  const [answers, setAnswers] = useState<boolean[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);

  /** Go to a question, or to the result once every habit is answered. */
  const go = (next: boolean[]) => {
    const done = next.length === ANT_CHECKS.length;
    flushSync(() => {
      saveAntAnswers(done ? ANT_CHECKS.filter((_, i) => next[i]).map((c) => c.id) : null);
      setAnswers(done ? [] : next);
    });
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  };

  if (!saved) {
    const step = answers.length;
    return (
      <QuestionScreen
        key={step}
        title={t.title}
        intro={t.intro}
        step={step}
        total={ANT_CHECKS.length}
        question={t.checks[ANT_CHECKS[step].id].text}
        options={[
          { label: t.yes, value: true },
          { label: t.no, value: false },
        ]}
        onAnswer={(yes) => go([...answers, yes])}
        onBack={() => go(answers.slice(0, -1))}
        headingRef={heading}
        labels={quiz}
      />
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
        onRetake={() => go([])}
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
