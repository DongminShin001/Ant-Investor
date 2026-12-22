"use client";

import { ArrowLeft, ArrowRight, ThumbsUp, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { investorType, oppositeType, TYPE_AXES, TYPE_QUESTIONS, type Answer } from "@/lib/play";
import { saveTypeAnswers, useTypeAnswers } from "@/lib/play-store";
import { Card } from "../ui";
import { AntGlyph } from "./AntGlyph";
import { ResultActions } from "./ResultActions";

/** Twelve either/or questions → one of 16 ant characters with strengths and weaknesses. */
export function TypeQuiz({
  locale,
  t,
  result,
}: {
  locale: string;
  t: Dictionary["play"]["type"];
  result: Dictionary["play"]["result"];
}) {
  const saved = useTypeAnswers();
  const [answers, setAnswers] = useState<Answer[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);

  /** Go to a question, or to the result once every question is answered. */
  const go = (next: Answer[]) => {
    const done = next.length === TYPE_QUESTIONS.length;
    flushSync(() => {
      saveTypeAnswers(done ? next : null);
      setAnswers(done ? [] : next);
    });
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  };

  if (!saved) {
    const step = answers.length;
    const total = TYPE_QUESTIONS.length;
    const q = t.questions[TYPE_QUESTIONS[step].id];
    return (
      <div className="space-y-6">
        <div className="space-y-2.5">
          <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-[44px]">{t.title}</h1>
          <p className="text-base leading-relaxed text-muted sm:text-lg">{t.intro}</p>
        </div>
        <Card className="space-y-6 p-5 sm:p-8">
          <div className="flex items-center gap-4">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-panel-2" aria-hidden>
              <div className="h-full rounded-full bg-accent-bg transition-[width]" style={{ width: `${((step + 1) / total) * 100}%` }} />
            </div>
            <span className="num text-sm text-faint">{fmt(t.progress, { n: step + 1, total })}</span>
          </div>
          <h2 ref={heading} tabIndex={-1} className="text-xl font-black leading-snug outline-none sm:text-2xl">
            {q.q}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["a", "b"] as const).map((side) => (
              // Keyed by question so a new question never inherits hover or press state.
              <button
                key={`${step}-${side}`}
                type="button"
                onClick={() => go([...answers, side])}
                className="min-h-20 rounded-2xl border border-border bg-panel px-5 py-4 text-left text-[17px] font-medium leading-relaxed hover:border-foreground hover:bg-cream"
              >
                {q[side]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(answers.slice(0, -1))}
            disabled={step === 0}
            className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-muted disabled:invisible"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> {t.previous}
          </button>
        </Card>
      </div>
    );
  }

  const { code, traits } = investorType(saved);
  const type = t.types[code];
  const opposite = oppositeType(code);

  return (
    <div className="space-y-6">
      <section className="space-y-5 rounded-3xl bg-ink p-6 text-on-ink sm:p-10">
        <div className="flex items-start justify-between gap-4">
          <h1 ref={heading} tabIndex={-1} className="outline-none">
            <span className="block text-sm font-bold text-ink-muted">{t.youAre}</span>
            <span className="mt-2 block text-4xl font-black leading-tight tracking-tight text-accent-bg sm:text-6xl">{type.name}</span>
            <span className="num mt-3 block text-xl font-bold tracking-widest">{code}</span>
          </h1>
          <AntGlyph className="h-16 w-16 shrink-0 text-accent-bg sm:h-28 sm:w-28" />
        </div>
        <p className="text-[17px] leading-relaxed text-ink-muted">{type.line}</p>
      </section>

      <ResultActions text={fmt(t.shareText, { name: type.name, code })} onRetake={() => go([])} labels={result} />

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-4 p-6">
          <h2 className="flex items-center gap-2 text-lg font-black">
            <ThumbsUp className="h-5 w-5 text-accent" aria-hidden /> {t.strengths}
          </h2>
          <ul className="space-y-3 leading-relaxed text-muted">
            {traits.map(({ letter }) => (
              <li key={letter}>{t.traits[letter].strength}</li>
            ))}
          </ul>
        </Card>
        <Card className="space-y-4 p-6">
          <h2 className="flex items-center gap-2 text-lg font-black">
            <TriangleAlert className="h-5 w-5 text-accent" aria-hidden /> {t.weaknesses}
          </h2>
          <ul className="space-y-3 leading-relaxed text-muted">
            {traits.map(({ letter }) => (
              <li key={letter}>{t.traits[letter].weakness}</li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="space-y-4 p-6">
        <h2 className="text-lg font-black">{t.codeTitle}</h2>
        <ul className="space-y-4">
          {TYPE_AXES.map(([left, right], i) => {
            const { letter, votes } = traits[i];
            const leftVotes = letter === left ? votes : 3 - votes;
            return (
              <li key={left} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm sm:gap-3">
                <span className={letter === left ? "font-bold" : "text-faint"}>
                  <span className="num">{left}</span> {t.traits[left].name}
                </span>
                <span className="flex gap-1" aria-hidden>
                  {[0, 1, 2].map((n) => (
                    <span key={n} className={`h-3 w-5 rounded-full sm:w-14 ${n < leftVotes === (letter === left) ? "bg-accent-bg" : "bg-panel-2"}`} />
                  ))}
                </span>
                <span className={`text-right ${letter === right ? "font-bold" : "text-faint"}`}>
                  {t.traits[right].name} <span className="num">{right}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="border-t border-border pt-4 text-sm leading-relaxed text-muted">
          {t.opposite} <strong className="text-foreground">{t.types[opposite].name}</strong> <span className="num">({opposite})</span>
        </p>
      </Card>

      <div className="flex flex-wrap gap-x-6">
        <Link href={`/${locale}/play/ant`} className="inline-flex min-h-11 items-center gap-1 font-bold">
          {t.next} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        <Link href={`/${locale}/my`} className="inline-flex min-h-11 items-center gap-1 font-bold">
          {result.journal} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
