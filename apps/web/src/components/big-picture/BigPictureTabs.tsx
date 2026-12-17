"use client";

import { useState } from "react";
import type { Trend } from "@/lib/analysis";
import { fmtSignedPct } from "@/lib/format";
import { WeatherIcon } from "../Badges";

type Scale = "week" | "month" | "year";

export interface BigPictureData {
  week: { days: { name: string; line: string; pct: number; today: boolean }[]; title: string };
  lastWeek: { title: string; pct: number; trend: Trend; weather: string; lines: string[] };
  months: { name: string; line: string; pct: number; trend: Trend; weather: string; current: boolean }[];
  years: { year: number; line: string; pct: number; trend: Trend; weather: string; current: boolean }[];
}

export interface BigPictureLabels {
  scales: Record<Scale, string>;
  today: string;
  monthly: string;
  inProgress: string;
  yearly: string;
  yearlyIntro: string;
  yearlyNote: string;
  viewMode: string;
}

const pctTone = (n: number) => (n >= 0 ? "text-up" : "text-down");

export function BigPictureTabs({ data, labels, intl }: { data: BigPictureData; labels: BigPictureLabels; intl: string }) {
  const [scale, setScale] = useState<Scale>("week");
  return (
    <div className="space-y-6">
      <div role="radiogroup" aria-label={labels.viewMode} className="flex w-fit gap-1 rounded-full bg-panel-2 p-1">
        {(["week", "month", "year"] as const).map((s) => (
          <button
            key={s}
            role="radio"
            aria-checked={scale === s}
            onClick={() => setScale(s)}
            className={`min-h-11 rounded-full px-6 text-[15px] font-bold transition ${scale === s ? "bg-panel text-foreground" : "text-muted"}`}
          >
            {labels.scales[s]}
          </button>
        ))}
      </div>

      {scale === "week" && (
        <div className="space-y-6">
          <section className="space-y-5 rounded-3xl border border-border bg-panel p-6 sm:p-8">
            <h2 className="text-xl font-black sm:text-2xl">{data.week.title}</h2>
            <ol className="grid gap-2.5 sm:grid-cols-5">
              {data.week.days.map((d) => (
                <li
                  key={d.name}
                  className={`space-y-2.5 rounded-2xl p-4 ${d.today ? "border-2 border-foreground" : "border border-border"}`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-bold">
                      {d.name}
                      {d.today ? ` · ${labels.today}` : ""}
                    </span>
                    <span className={`num text-sm font-semibold ${pctTone(d.pct)}`}>{fmtSignedPct(d.pct, intl)}</span>
                  </div>
                  <p className="text-sm leading-relaxed">{d.line}</p>
                </li>
              ))}
            </ol>
          </section>
          <section className="space-y-4 rounded-3xl border border-border bg-panel p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-xl font-black">{data.lastWeek.title}</h2>
              <span className="flex items-center gap-1.5 font-bold">
                <WeatherIcon trend={data.lastWeek.trend} className="h-5 w-5" />
                {data.lastWeek.weather} · <span className={`num ${pctTone(data.lastWeek.pct)}`}>{fmtSignedPct(data.lastWeek.pct, intl)}</span>
              </span>
            </div>
            <ol className="space-y-2.5">
              {data.lastWeek.lines.map((l, i) => (
                <li key={i} className="flex gap-3 text-base leading-relaxed">
                  <span className="num font-bold text-faint">{i + 1}</span>
                  {l}
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}

      {scale === "month" && (
        <section className="rounded-3xl border border-border bg-panel p-6 sm:p-8">
          <h2 className="mb-2 text-xl font-black sm:text-2xl">{labels.monthly}</h2>
          <ul className="divide-y divide-border">
            {data.months.map((m) => (
              <li key={m.name} className="grid grid-cols-[88px_1fr_auto] items-start gap-x-4 gap-y-1 py-5 sm:grid-cols-[110px_110px_80px_1fr]">
                <span className="flex flex-col">
                  <span className="text-[17px] font-bold">{m.name}</span>
                  {m.current && <span className="text-xs text-faint">{labels.inProgress}</span>}
                </span>
                <span className="flex items-center gap-1.5 font-bold">
                  <WeatherIcon trend={m.trend} className="h-4 w-4" />
                  {m.weather}
                </span>
                <span className={`num font-semibold ${pctTone(m.pct)}`}>{fmtSignedPct(m.pct, intl)}</span>
                <p className="col-span-3 text-[15px] leading-relaxed sm:col-span-1">{m.line}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {scale === "year" && (
        <section className="space-y-5 rounded-3xl border border-border bg-panel p-6 sm:p-8">
          <div className="space-y-1.5">
            <h2 className="text-xl font-black sm:text-2xl">{labels.yearly}</h2>
            <p className="text-[15px] text-muted">{labels.yearlyIntro}</p>
          </div>
          <ol className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {data.years.map((y) => (
              <li key={y.year} className={`space-y-2.5 rounded-2xl p-5 ${y.current ? "border-2 border-foreground" : "border border-border"}`}>
                <span className="num block text-xl font-black">{y.year}</span>
                <span className="flex items-center gap-1.5 font-bold">
                  <WeatherIcon trend={y.trend} className="h-4 w-4" />
                  {y.weather}
                </span>
                <span className={`num block text-3xl font-bold ${pctTone(y.pct)}`}>{fmtSignedPct(y.pct, intl)}</span>
                <p className="text-sm leading-relaxed text-muted">{y.line}</p>
              </li>
            ))}
          </ol>
          <p className="text-xs text-faint">{labels.yearlyNote}</p>
        </section>
      )}
    </div>
  );
}
