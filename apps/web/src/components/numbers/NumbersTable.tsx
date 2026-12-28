"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fmt } from "@/i18n/config";
import type { MacroNumber } from "@/content/types";
import { DAILY_NUMBERS, MAX_PINS, NUMBER_CATEGORIES, type NumberCategory, type NumberKey } from "@/lib/numbers";
import { togglePin, usePins } from "@/lib/pins";
import { LocalTime } from "../LocalTime";

export interface NumbersLabels {
  categories: Record<"all" | NumberCategory, string>;
  cols: { name: string; now: string; prev: string; next: string };
  pinnedCount: string;
  pin: string;
  unpin: string;
  full: string;
  daily: string;
  ny: string;
  names: Record<NumberKey, string>;
  notes: Partial<Record<NumberKey, string>>;
}

/** Every number we track, filterable by category, with a star to show it on the home page. */
export function NumbersTable({ numbers, labels, locale, intl }: { numbers: MacroNumber[]; labels: NumbersLabels; locale: string; intl: string }) {
  const pins = usePins();
  const [cat, setCat] = useState<"all" | NumberCategory>("all");
  const [full, setFull] = useState(false);
  const rows = numbers.filter((n) => cat === "all" || n.category === cat);

  return (
    <section className="space-y-5 rounded-3xl border border-border bg-panel p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {(["all", ...NUMBER_CATEGORIES] as const).map((c) => (
            <button
              key={c}
              role="radio"
              aria-checked={cat === c}
              onClick={() => setCat(c)}
              className={`min-h-10 shrink-0 rounded-full px-4 text-sm transition ${
                cat === c ? "bg-ink font-bold text-on-ink" : "border border-border text-muted hover:text-foreground"
              }`}
            >
              {labels.categories[c]}
            </button>
          ))}
        </div>
        <span className="text-sm font-bold text-accent" aria-live="polite">
          {full ? labels.full : fmt(labels.pinnedCount, { n: pins.length, max: MAX_PINS })}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[15px]">
          <thead>
            <tr className="text-left text-sm text-faint">
              <th scope="col" className="w-14 border-b border-border pb-3 font-medium">
                <span className="sr-only">★</span>
              </th>
              <th scope="col" className="border-b border-border pb-3 pr-3 font-medium">{labels.cols.name}</th>
              <th scope="col" className="border-b border-border pb-3 pr-3 text-right font-medium">{labels.cols.now}</th>
              <th scope="col" className="border-b border-border pb-3 pr-3 text-right font-medium">{labels.cols.prev}</th>
              <th scope="col" className="border-b border-border pb-3 pl-3 font-medium">{labels.cols.next}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((n) => {
              const pinned = pins.includes(n.key);
              const name = labels.names[n.key];
              return (
                <tr key={n.key}>
                  <td className="border-b border-border py-3">
                    <button
                      onClick={() => setFull(!togglePin(pins, n.key))}
                      aria-pressed={pinned}
                      aria-label={fmt(pinned ? labels.unpin : labels.pin, { name })}
                      className={`flex h-10 w-10 items-center justify-center rounded-full ${pinned ? "bg-soft" : "border border-border"}`}
                    >
                      <Star className={`h-5 w-5 ${pinned ? "fill-accent-bg text-accent" : "text-faint"}`} aria-hidden />
                    </button>
                  </td>
                  <th scope="row" className="border-b border-border py-3 pr-3 text-left font-normal">
                    <span className="block font-bold">{name}</span>
                    <span className="block text-sm text-faint">{labels.notes[n.key]}</span>
                  </th>
                  <td className="num border-b border-border py-3 pr-3 text-right text-lg font-bold">{n.value}</td>
                  <td className="num border-b border-border py-3 pr-3 text-right text-faint">{n.previous}</td>
                  <td className="border-b border-border py-3 pl-3 text-sm">
                    {n.next === null ? (
                      <span className="text-faint">{DAILY_NUMBERS.includes(n.key) ? labels.daily : "–"}</span>
                    ) : n.event ? (
                      <Link href={`/${locale}/calendar/${n.event}`} className="font-medium underline underline-offset-2">
                        <LocalTime iso={n.next} intl={intl} nyLabel={labels.ny} />
                      </Link>
                    ) : (
                      <LocalTime iso={n.next} intl={intl} nyLabel={labels.ny} />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
