import type { Mood } from "@/content/types";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmtDay } from "@/lib/format";
import { moodStep } from "@/lib/mood";
import { StepScale, Swap } from "./ui";

const signed = (n: number, intl: string) =>
  new Intl.NumberFormat(intl, { signDisplay: "exceptZero", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

/** The Ant Mood Meter: one word in Easy; the score and what is behind it in Advanced. `noWord` when the word already stands next to it. */
export function MoodMeter({ mood, intl, dict, noWord = false }: { mood: Mood; intl: string; dict: Dictionary; noWord?: boolean }) {
  const t = dict.mood;
  const step = t.steps[moodStep(mood.score)];
  return (
    <div className="space-y-4">
      <div className={`flex items-baseline gap-3 ${noWord ? "easy:hidden" : ""}`}>
        <span className="num text-5xl font-bold leading-none easy:hidden sm:text-7xl">{mood.score}</span>
        <span className="text-2xl font-bold">{step}</span>
      </div>
      <StepScale steps={t.steps} active={moodStep(mood.score)} marker={mood.score} label={`${mood.score}/100 ${step}`} />
      <p className="flex flex-wrap justify-between gap-x-3 text-xs text-muted">
        <span>{fmt(t.dataFor, { date: fmtDay(mood.date, intl) })}</span>
        <span>
          {fmt(t.weekAgo, { step: t.steps[moodStep(mood.weekAgo)] })}
          <span className="num easy:hidden"> ({mood.weekAgo})</span>
        </span>
      </p>
      <p className="text-sm leading-relaxed text-faint">
        <Swap easy={t.easyAbout} adv={t.about} />
      </p>
      <dl className="space-y-1.5 text-sm easy:hidden">
        <div className="flex justify-between gap-3 font-bold">
          <dt>{t.stress}</dt>
          <dd className="num">{signed(mood.stress, intl)}</dd>
        </div>
        <div className="pt-1 text-xs text-faint">{t.partsTitle}</div>
        {mood.parts.map((p) => (
          <div key={p.key} className="flex justify-between gap-3 text-muted">
            <dt>{t.parts[p.key]}</dt>
            <dd className="num">{signed(p.value, intl)}</dd>
          </div>
        ))}
      </dl>
      <a href="https://www.financialresearch.gov/financial-stress-index/" className="inline-block text-xs text-faint underline hover:text-muted" target="_blank" rel="noopener noreferrer">
        {t.source}
      </a>
    </div>
  );
}
