"use client";

import type { NumberKey } from "@/lib/numbers";
import { usePins } from "@/lib/pins";

export interface NumberItem {
  key: NumberKey;
  name: string;
  note?: string;
  value: string;
}

/** The numbers the reader pinned (defaults until they choose). */
export function KeyNumbersHome({ items, tiles = false }: { items: NumberItem[]; tiles?: boolean }) {
  const pins = usePins();
  const shown = pins.map((k) => items.find((i) => i.key === k)).filter((i): i is NumberItem => !!i);
  if (tiles)
    return (
      <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
        {shown.map((n) => (
          <li key={n.key} className="space-y-1 rounded-2xl border border-border bg-panel px-4 py-3 sm:px-5 sm:py-4">
            <span className="block text-xs text-faint sm:text-sm">{n.name}</span>
            <span className="num block text-xl font-bold sm:text-[28px] sm:leading-tight">{n.value}</span>
            <span className="block text-xs leading-snug text-muted sm:text-sm">{n.note}</span>
          </li>
        ))}
      </ul>
    );
  return (
    <ul className="divide-y divide-border">
      {shown.map((n) => (
        <li key={n.key} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
          <span className="min-w-0">
            <span className="block text-[15px] font-medium">{n.name}</span>
            <span className="block text-xs text-faint">{n.note}</span>
          </span>
          <span className="num shrink-0 text-lg font-bold">{n.value}</span>
        </li>
      ))}
    </ul>
  );
}
