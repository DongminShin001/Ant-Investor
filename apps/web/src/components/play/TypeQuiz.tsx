"use client";

import { ArrowRight, ThumbsUp, TriangleAlert, Users } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { antPercent, investorType, matchPath, oppositeType, TYPE_AXES, TYPE_QUESTIONS, type Answer } from "@/lib/play";
import { saveTypeAnswers, useAntAnswers, useFriend, useTypeAnswers } from "@/lib/play-store";
import { Card } from "../ui";
import { AntGlyph } from "./AntGlyph";
import { QuestionScreen } from "./QuestionScreen";
import { ResultActions } from "./ResultActions";

/** Twelve either/or questions → one of 16 ant characters with strengths and weaknesses. */
export function TypeQuiz({
  locale,
  t,
  quiz,
  result,
  match,
}: {
  locale: string;
  t: Dictionary["play"]["type"];
  quiz: Dictionary["play"]["quiz"];
  result: Dictionary["play"]["result"];
  match: Pick<Dictionary["play"]["match"], "waiting" | "privacy">;
}) {
  const saved = useTypeAnswers();
  const antAnswers = useAntAnswers();
  const friend = useFriend();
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
    const q = t.questions[TYPE_QUESTIONS[step].id];
    return (
      <QuestionScreen<Answer>
        key={step}
        title={t.title}
        intro={t.intro}
        step={step}
        total={TYPE_QUESTIONS.length}
        question={q.q}
        options={[
          { label: q.a, value: "a" },
          { label: q.b, value: "b" },
        ]}
        onAnswer={(side) => go([...answers, side])}
        onBack={() => go(answers.slice(0, -1))}
        headingRef={heading}
        labels={quiz}
      />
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

      {friend && (
        <Link
          href={matchPath(locale, friend.code, friend.ant)}
          className="flex min-h-14 items-center gap-3 rounded-2xl bg-soft px-5 py-3 font-bold text-on-soft"
        >
          <Users className="h-5 w-5 shrink-0" aria-hidden />
          <span className="flex-1">{fmt(match.waiting, { name: t.types[friend.code].name })}</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
        </Link>
      )}

      <div className="space-y-1">
        <ResultActions
          text={fmt(t.shareText, { name: type.name, code })}
          path={matchPath(locale, code, antAnswers && antPercent(antAnswers))}
          onRetake={() => go([])}
          labels={result}
        />
        <p className="text-sm text-faint">{match.privacy}</p>
      </div>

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
