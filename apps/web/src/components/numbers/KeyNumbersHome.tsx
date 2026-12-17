"use client";

import type { NumberKey } from "@/lib/market-sample";
import { usePins } from "@/lib/pins";

export interface NumberItem {
  key: NumberKey;
  name: string;
  note: string;
  value: string;
}

/** The numbers the reader pinned (defaults until they choose). */
export function KeyNumbersHome({ items }: { items: NumberItem[] }) {
  const pins = usePins();
  const shown = pins.map((k) => items.find((i) => i.key === k)).filter((i): i is NumberItem => !!i);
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
