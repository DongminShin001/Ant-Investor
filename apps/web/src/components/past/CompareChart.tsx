"use client";

import { useState } from "react";
import { fmt } from "@/i18n/config";
import { fmtSignedPct } from "@/lib/format";
import { gridSteps, valueAt, type PastPoint } from "@/lib/past-markets";

export interface CompareLine {
  key: string;
  name: string;
  /** When it started, or what the line is made of. */
  note?: string;
  points: PastPoint[];
  /** Drawn thicker. */
  strong?: boolean;
}

export interface CompareLabels {
  /** What the chart shows, for screen readers. */
  chart: string;
  start: string;
  months: string;
  year: string;
  years: string;
  hide: string;
  show: string;
}

const color = (i: number) => `var(--series-${i + 1})`;

/** Lines on top of each other, all starting at 0%. The table under it names the lines and shows or hides them. */
export function CompareChart({ lines, months, marks, labels, intl, compact = false }: { lines: CompareLine[]; months: number; marks: readonly number[]; labels: CompareLabels; intl: string; compact?: boolean }) {
  const [hidden, setHidden] = useState<readonly string[]>([]);
  const [at, setAt] = useState<number | null>(null);

  const drawn = lines.map((l, i) => ({ ...l, color: color(i) }));
  const seen = drawn.filter((l) => !hidden.includes(l.key));
  const grid = gridSteps(seen.flatMap((l) => l.points.map((p) => p.pct)));
  const [low, high] = [grid[0], grid[grid.length - 1]];
  const x = (month: number) => (month / months) * 100;
  const y = (pct: number) => ((high - pct) / (high - low)) * 100;

  const stops = [...new Set(lines.flatMap((l) => l.points.map((p) => p.month)))].sort((a, b) => a - b);
  const span = (m: number) => (m === 0 ? labels.start : m === 12 ? labels.year : m % 12 === 0 ? fmt(labels.years, { n: m / 12 }) : fmt(labels.months, { n: m }));
  const ticks = [0, 1, 2, 3, 4].map((i) => (months / 4) * i);
  const pct = (v: number | undefined) => (v === undefined ? "–" : fmtSignedPct(v, intl));

  const point = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const month = ((e.clientX - box.left) / box.width) * months;
    setAt(stops.reduce((best, s) => (Math.abs(s - month) < Math.abs(best - month) ? s : best), 0));
  };
  const step = (e: React.KeyboardEvent) => {
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    const now = at === null ? 0 : stops.indexOf(at) + by;
    setAt(stops[Math.min(stops.length - 1, Math.max(0, now))]);
  };
  const reading = at === null ? [] : seen.map((l) => ({ ...l, value: valueAt(l.points, at) })).filter((l) => l.value !== undefined).sort((a, b) => b.value! - a.value!);

  return (
    <div className="space-y-4">
      <div className={`relative ml-12 mr-3 ${compact ? "h-52" : "h-64 sm:h-80"}`}>
        {grid.map((g) => (
          <span key={g} className="num absolute -left-12 w-10 -translate-y-1/2 text-right text-xs text-faint" style={{ top: `${y(g)}%` }} aria-hidden>
            {fmtSignedPct(g, intl, 0)}
          </span>
        ))}
        <div
          role="img"
          tabIndex={0}
          aria-label={labels.chart}
          className="absolute inset-0 touch-pan-y rounded outline-offset-4"
          onPointerMove={point}
          onPointerDown={point}
          onPointerLeave={() => setAt(null)}
          onBlur={() => setAt(null)}
          onKeyDown={step}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
            {grid.map((g) => (
              <line key={g} x1="0" x2="100" y1={y(g)} y2={y(g)} stroke={g === 0 ? "var(--faint)" : "var(--border)"} strokeWidth="1" vectorEffect="non-scaling-stroke" />
            ))}
            {at !== null && <line x1={x(at)} x2={x(at)} y1="0" y2="100" stroke="var(--faint)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
            {seen.map((l) => (
              <polyline
                key={l.key}
                points={l.points.map((p) => `${x(p.month)},${y(p.pct)}`).join(" ")}
                fill="none"
                stroke={l.color}
                strokeWidth={l.strong ? 4 : 2}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {/* Dots are HTML, because the drawing is stretched to the width of the card. */}
          {seen.map((l) => {
            const p = at === null ? l.strong && l.points.at(-1) : l.points.find((q) => q.month === at);
            return p ? (
              <span
                key={l.key}
                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-panel"
                style={{ left: `${x(p.month)}%`, top: `${y(p.pct)}%`, background: l.color }}
                aria-hidden
              />
            ) : null;
          })}
          {at !== null && (
            <div
              className="pointer-events-none absolute top-0 z-10 w-max max-w-60 space-y-1 rounded-xl border border-border bg-panel p-3 text-xs shadow-lg"
              style={x(at) > 50 ? { right: `calc(${100 - x(at)}% + 12px)` } : { left: `calc(${x(at)}% + 12px)` }}
              aria-live="polite"
            >
              <p className="font-bold">{span(at)}</p>
              {reading.map((l) => (
                <p key={l.key} className="flex items-center gap-2">
                  <span className="h-0.5 w-3 shrink-0 rounded" style={{ background: l.color }} aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-muted">{l.name}</span>
                  <span className="num font-bold">{pct(l.value)}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="relative ml-12 mr-3 h-4 text-xs text-faint" aria-hidden>
        {ticks.map((m, i) => (
          <span key={m} className={`absolute whitespace-nowrap ${i === 0 ? "" : i === ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2"}`} style={{ left: `${x(m)}%` }}>
            {span(m)}
          </span>
        ))}
      </div>

      <table className="w-full text-sm">
        <thead className="sr-only sm:not-sr-only">
          <tr className="text-xs text-faint">
            <td />
            {marks.map((m) => (
              <th key={m} scope="col" className="pb-1 pl-2 text-right font-medium">
                {span(m)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {drawn.map((l) => {
            const off = hidden.includes(l.key);
            return (
              <tr key={l.key} className={`border-t border-border ${off ? "opacity-50" : ""}`}>
                <th scope="row" className="text-left font-normal">
                  <button
                    onClick={() => setHidden(off ? hidden.filter((k) => k !== l.key) : [...hidden, l.key])}
                    aria-pressed={!off}
                    title={off ? labels.show : labels.hide}
                    className="flex min-h-11 w-full items-center gap-2.5 text-left"
                  >
                    <span className={`w-5 shrink-0 rounded ${l.strong ? "h-1" : "h-0.5"}`} style={{ background: l.color }} aria-hidden />
                    <span className="min-w-0">
                      <span className={`block leading-snug ${l.strong ? "font-bold" : ""}`}>{l.name}</span>
                      <span className="block text-xs text-faint">{l.note}</span>
                    </span>
                  </button>
                </th>
                {marks.map((m) => (
                  <td key={m} className="num pl-2 text-right font-medium">
                    {pct(valueAt(l.points, m))}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
