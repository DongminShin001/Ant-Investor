"use client";

import { AlertTriangle, ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { Trend } from "@/lib/analysis";
import { MAX } from "@/lib/diary-model";
import { useJournal, writeJournal } from "@/lib/journal";
import { FREE_LIMIT, setMyIndex, useMyIndex } from "@/lib/my-index";
import { UNIVERSE, UNIVERSE_GROUPS, type UniverseItem } from "@/lib/universe";
import { WeatherIcon } from "../Badges";

export interface StartLabels {
  s: Dictionary["start"];
  weather: Record<Trend, string>;
}

/** Sign-up flow on this device: pick stocks → write why → done. No account needed yet. */
export function StartFlow({
  locale,
  available,
  trends,
  labels,
}: {
  locale: "en" | "ko";
  /** Tickers that have sample data (only these can be picked for now). */
  available: string[];
  /** Null on a site without prices: then there is no weather to preview. */
  trends: Record<string, Trend> | null;
  labels: StartLabels;
}) {
  const s = labels.s;
  const saved = useMyIndex();
  const journal = useJournal();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<string[] | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const chosen = picked ?? saved;

  const toggle = (t: string) => {
    const cur = chosen;
    if (cur.includes(t)) setPicked(cur.filter((x) => x !== t));
    else if (cur.length < FREE_LIMIT) setPicked([...cur, t]);
  };

  const name = (u: UniverseItem) => u[locale];

  return (
    <div className="space-y-7">
      <ol aria-label={s.steps.join(" · ")} className="flex flex-wrap gap-2">
        {s.steps.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm ${
              i === step ? "bg-ink font-bold text-on-ink" : "border border-border bg-panel text-muted"
            }`}
          >
            <span className="num">{i + 1}</span>
            {label}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="flex flex-wrap items-start gap-8">
          <div className="min-w-0 flex-[999_1_600px] space-y-5">
            <div className="space-y-2">
              <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-[40px]">{s.title}</h1>
              <p className="text-[17px] text-muted">{s.intro}</p>
            </div>
            {UNIVERSE_GROUPS.map((g) => (
              <section key={g} className="space-y-3.5 rounded-3xl border border-border bg-panel p-6">
                <h2 className="text-[15px] font-bold text-muted">{s.groups[g]}</h2>
                {g === "leveraged" && (
                  <p className="flex gap-2 rounded-2xl bg-cream px-4 py-3 text-sm leading-relaxed text-muted">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                    {s.leveragedWarn}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {UNIVERSE.filter((u) => u.group === g).map((u) => {
                    const can = available.includes(u.ticker);
                    const on = chosen.includes(u.ticker);
                    return (
                      <button
                        key={u.ticker}
                        type="button"
                        onClick={() => can && toggle(u.ticker)}
                        disabled={!can}
                        aria-pressed={on}
                        title={can ? undefined : s.soonHint}
                        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[15px] transition ${
                          on
                            ? "border-2 border-foreground bg-ink font-bold text-on-ink"
                            : can
                              ? "border border-border bg-panel hover:border-foreground"
                              : "cursor-not-allowed border border-dashed border-border text-faint"
                        }`}
                      >
                        {on && <Check className="h-4 w-4" aria-hidden />}
                        {name(u)} <span className={`num text-sm ${on ? "opacity-70" : "text-faint"}`}>{u.ticker}</span>
                        {!can && <span className="text-xs">· {s.soon}</span>}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <aside className="min-w-0 flex-[1_1_300px] space-y-4 md:sticky md:top-32">
            {trends && (
            <section className="space-y-4 rounded-3xl border border-border bg-panel p-6">
              <h2 className="text-[17px] font-bold">{s.previewTitle}</h2>
              {chosen.length === 0 ? (
                <p className="text-sm text-faint">{s.previewEmpty}</p>
              ) : (
                <ul className="space-y-2.5">
                  {chosen.map((t) => (
                    <li key={t} className="flex items-center justify-between">
                      <span className="num font-bold">{t}</span>
                      <span className="flex items-center gap-1.5 text-sm">
                        {trends[t] && (
                          <>
                            <WeatherIcon trend={trends[t]} />
                            {labels.weather[trends[t]]}
                          </>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs font-bold text-accent">{fmt(s.picked, { n: chosen.length })} · {FREE_LIMIT}</p>
            </section>
            )}
            <section className="space-y-3 rounded-3xl bg-ink p-6 text-on-ink">
              <h2 className="font-bold text-accent-bg">{s.benefitsTitle}</h2>
              <ul className="space-y-2 text-[15px]">
                {s.benefits.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </section>
            <button
              type="button"
              disabled={chosen.length === 0}
              onClick={() => {
                setMyIndex(chosen);
                setDrafts(Object.fromEntries(chosen.map((t) => [t, journal[t]?.text ?? ""])));
                setStep(1);
              }}
              className="flex min-h-14 w-full items-center justify-center gap-1 rounded-2xl bg-accent-bg text-[17px] font-bold text-on-accent disabled:opacity-50"
            >
              {s.next} <ArrowRight className="h-5 w-5" aria-hidden />
            </button>
            <p className="text-center text-sm text-faint">{s.noCard}</p>
            <Link href={`/${locale}`} className="flex min-h-11 items-center justify-center text-sm text-muted">
              {s.later}
            </Link>
          </aside>
        </div>
      )}

      {step === 1 && (
        <form
          className="max-w-2xl space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            Object.entries(drafts).forEach(([t, text]) => writeJournal(t, text));
            setStep(2);
          }}
        >
          <div className="space-y-2">
            <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-[40px]">{s.reasonTitle}</h1>
            <p className="text-[17px] text-muted">{s.reasonIntro}</p>
          </div>
          {chosen.map((t) => (
            <div key={t} className="space-y-2 rounded-3xl border border-border bg-panel p-5">
              <label htmlFor={`why-${t}`} className="num block font-bold">
                {t}
              </label>
              <textarea
                id={`why-${t}`}
                rows={2}
                maxLength={MAX.reason}
                value={drafts[t] ?? ""}
                onChange={(e) => setDrafts({ ...drafts, [t]: e.target.value })}
                placeholder={s.reasonPlaceholder}
                className="w-full rounded-xl border border-border bg-panel px-3 py-2.5 text-[15px] outline-none focus:border-foreground"
              />
            </div>
          ))}
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(0)} className="min-h-12 rounded-2xl border border-border px-6 font-bold">
              {s.back}
            </button>
            <button type="submit" className="min-h-12 flex-1 rounded-2xl bg-ink font-bold text-on-ink">
              {s.next}
            </button>
          </div>
        </form>
      )}

      {step === 2 && (
        <section className="max-w-2xl space-y-4 rounded-3xl border border-border bg-panel p-8">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-bg text-on-accent">
            <Check className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="text-3xl font-black">{s.doneTitle}</h1>
          <p className="text-[17px] leading-relaxed text-muted">{s.doneBody}</p>
          <Link
            href={`/${locale}/my`}
            className="inline-flex min-h-12 items-center gap-1 rounded-2xl bg-ink px-6 font-bold text-on-ink"
          >
            {s.toMy} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </section>
      )}
    </div>
  );
}
