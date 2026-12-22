"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState, type Ref } from "react";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";

/** How long the tapped answer stays highlighted before the next question (ms). */
const PICK_MS = 220;

/**
 * One question filling the phone screen: progress on top, big answers near the thumb,
 * and a tap moves on by itself. Give it a `key` per question so each one starts fresh.
 */
export function QuestionScreen<T>({
  title,
  intro,
  step,
  total,
  question,
  options,
  onAnswer,
  onBack,
  headingRef,
  labels,
}: {
  title: string;
  /** Shown on the first question only, for people who arrive from a shared link. */
  intro: string;
  /** 0-based. */
  step: number;
  total: number;
  question: string;
  options: { label: string; value: T }[];
  onAnswer: (value: T) => void;
  onBack: () => void;
  headingRef: Ref<HTMLHeadingElement>;
  labels: Dictionary["play"]["quiz"];
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const pick = (i: number) => {
    if (timer.current) return; // A double tap must not answer the next question too.
    setPicked(i);
    timer.current = setTimeout(() => onAnswer(options[i].value), PICK_MS);
  };

  return (
    // On phones: screen height minus the header, the bottom tabs and the page padding.
    <section className="flex min-h-[calc(100dvh-13.5rem)] flex-col gap-6 short:gap-3 rounded-3xl border border-border bg-panel p-5 short:py-3 sm:p-8 md:min-h-[30rem]">
      <div className="space-y-3">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            disabled={step === 0 || picked !== null}
            className={`-ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm font-bold text-muted ${step === 0 ? "invisible" : ""}`}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> {labels.back}
          </button>
          <span className="num text-sm text-faint">{fmt(labels.progress, { n: step + 1, total })}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-panel-2" aria-hidden>
          <div className="h-full rounded-full bg-accent-bg" style={{ width: `${((step + 1) / total) * 100}%` }} />
        </div>
      </div>

      <div className="quiz-in flex flex-1 flex-col justify-center gap-3">
        <h1 className="text-sm font-bold text-accent">{title}</h1>
        {step === 0 && <p className="leading-relaxed text-muted short:hidden">{intro}</p>}
        <h2 ref={headingRef} tabIndex={-1} className="text-[26px] font-black leading-snug tracking-tight outline-none short:text-[22px] sm:text-4xl sm:leading-snug">
          {question}
        </h2>
      </div>

      <div className="grid gap-3 short:gap-2 sm:grid-cols-2">
        {options.map((o, i) => (
          <button
            key={o.label}
            type="button"
            onClick={() => pick(i)}
            className={`min-h-20 rounded-2xl border-2 px-5 py-4 text-left text-lg short:min-h-14 short:py-2.5 short:text-base font-bold leading-snug ${
              picked === i ? "border-foreground bg-accent-bg text-on-accent" : "border-border bg-panel hover:border-foreground"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </section>
  );
}
