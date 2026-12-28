"use client";

import { ArrowRight, Check, ExternalLink, Lightbulb, X } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmtDay } from "@/lib/format";
import { saveWhyPicks, useWhyPicks } from "@/lib/play-store";
import { markToday } from "@/lib/streak";
import { WHY_TRIES, whySquares, whyStatus, type WhyQuestion } from "@/lib/why";
import { Card } from "../ui";
import { ResultActions } from "./ResultActions";

const NO_PICKS: number[] = [];

/** One real price move, four reasons, three tries, a clue after each wrong one. */
export function WhyQuiz({
  q,
  isToday,
  locale,
  intl,
  brand,
  t,
  result,
  next,
}: {
  q: WhyQuestion;
  isToday: boolean;
  locale: string;
  intl: string;
  brand: string;
  t: Dictionary["play"]["why"];
  result: Dictionary["play"]["result"];
  /** Label of the link to the investor type quiz. */
  next: string;
}) {
  const saved = useWhyPicks()[q.n];
  const picks = saved?.id === q.id ? saved.picks : NO_PICKS;
  const status = whyStatus(picks, q.answer);
  const resultRef = useRef<HTMLHeadingElement>(null);

  const pick = (option: number) => {
    const all = [...picks, option];
    flushSync(() => saveWhyPicks(q.n, q.id, all));
    if (whyStatus(all, q.answer) !== "playing") {
      if (isToday) markToday();
      window.scrollTo({ top: 0 });
      resultRef.current?.focus({ preventScroll: true });
    }
  };

  const up = q.pct > 0;
  const pct = new Intl.NumberFormat(intl, { style: "percent", maximumFractionDigits: 1 }).format(Math.abs(q.pct) / 100);
  const headline = (
    <>
      {q.what} <span className={`whitespace-nowrap ${up ? "text-up" : "text-down"}`}>{fmt(up ? t.up : t.down, { pct })}</span>
    </>
  );

  if (status === "playing") {
    const left = WHY_TRIES - picks.length;
    return (
      <section className="space-y-5 rounded-3xl border border-border bg-panel p-5 sm:p-8">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-bold text-accent">{fmt(t.number, { n: q.n })}</span>
          <span className="text-faint">{left === 1 ? t.lastTry : fmt(t.triesLeft, { n: left })}</span>
        </div>
        <div className="space-y-2">
          <p className="text-muted">{fmt(t.date, { date: fmtDay(q.date, intl) })}</p>
          <h1 className="text-[26px] font-black leading-snug tracking-tight sm:text-4xl sm:leading-snug">
            {headline} {t.question}
          </h1>
        </div>
        <div role="status" className="space-y-2 empty:hidden">
          {picks.length > 0 && (
            <>
              <p className="font-bold">{t.wrong}</p>
              {q.clues.slice(0, picks.length).map((clue) => (
                <p key={clue} className="flex gap-2.5 rounded-2xl bg-soft px-4 py-3 leading-relaxed text-on-soft">
                  <Lightbulb className="mt-1 h-4 w-4 shrink-0" aria-hidden />
                  <span>
                    <strong>{t.clue}:</strong> {clue}
                  </span>
                </p>
              ))}
            </>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {q.options.map((label, i) => {
            const tried = picks.includes(i);
            return (
              <button
                key={label}
                type="button"
                disabled={tried}
                onClick={() => pick(i)}
                className={`flex min-h-16 items-center justify-between gap-3 rounded-2xl border-2 border-border px-5 py-3 text-left text-lg font-bold leading-snug ${
                  tried ? "bg-panel-2 text-faint line-through" : "bg-panel hover:border-foreground"
                }`}
              >
                {label}
                {tried && <X className="h-5 w-5 shrink-0" aria-hidden />}
              </button>
            );
          })}
        </div>
        <p className="text-sm text-faint">{t.realEvent}</p>
      </section>
    );
  }

  const solved = status === "solved";
  const shareText = [
    `${brand} · ${fmt(t.number, { n: q.n })}`,
    whySquares(picks, q.answer),
    solved ? fmt(t.shareSolved, { n: picks.length }) : t.shareMissed,
  ].join("\n");

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-3xl bg-ink p-6 text-on-ink sm:p-10">
        <p className="text-sm font-bold text-ink-muted">{fmt(t.number, { n: q.n })}</p>
        <h1 ref={resultRef} tabIndex={-1} className="text-3xl font-black tracking-tight text-accent-bg outline-none sm:text-5xl">
          {solved ? fmt(t.solved, { n: picks.length }) : t.missed}
        </h1>
        <div
          className="flex gap-2"
          role="img"
          aria-label={fmt(t.squares, { tries: picks.length, result: solved ? t.squaresSolved : t.squaresMissed })}
        >
          {picks.map((p) => (
            <span
              key={p}
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${p === q.answer ? "bg-accent-bg text-on-accent" : "bg-ink-line text-ink-muted"}`}
            >
              {p === q.answer ? <Check className="h-6 w-6" aria-hidden /> : <X className="h-6 w-6" aria-hidden />}
            </span>
          ))}
        </div>
      </section>

      <ResultActions text={shareText} path={`/${locale}/play/why/${q.n}`} shareLabel={t.share} labels={result} />

      <Card className="space-y-4 p-6 sm:p-8">
        <p className="leading-relaxed text-muted">
          {fmt(t.date, { date: fmtDay(q.date, intl) })} · {headline}
        </p>
        <div className="space-y-2">
          <h2 className="text-sm font-bold text-accent">{t.answer}</h2>
          <p className="text-xl font-black leading-snug sm:text-2xl">{q.options[q.answer]}</p>
          <p className="leading-relaxed text-muted">{q.why}</p>
        </div>
        <div className="rounded-2xl bg-cream p-4">
          <h2 className="text-sm font-bold">{t.lesson}</h2>
          <p className="mt-1 leading-relaxed text-muted">{q.lesson}</p>
        </div>
        <a
          href={q.source}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold underline"
        >
          {fmt(t.source, { site: new URL(q.source).hostname.replace(/^www\./, "") })} <ExternalLink className="h-4 w-4" aria-hidden />
        </a>
      </Card>

      {isToday && <p className="text-muted">{t.tomorrow}</p>}
      <div className="flex flex-wrap gap-x-6">
        {!isToday && (
          <Link href={`/${locale}/play/why`} className="inline-flex min-h-11 items-center gap-1 font-bold">
            {t.today} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        )}
        <Link href={`/${locale}/play/type`} className="inline-flex min-h-11 items-center gap-1 font-bold">
          {next} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
