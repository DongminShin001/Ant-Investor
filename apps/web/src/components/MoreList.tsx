"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

/** A list that starts short and opens with one tap. Every row is in the page, only hidden. */
export function MoreList({
  items,
  phone,
  desktop = Infinity,
  labels,
  tiles = false,
}: {
  items: { key: string; node: ReactNode }[];
  /** Rows shown at first on a phone. */
  phone: number;
  /** Rows shown at first on a wider screen (default: all). */
  desktop?: number;
  labels: { all: string; less: string };
  /** Cards side by side on wider screens, instead of one long column. */
  tiles?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const hidden = (i: number) => (open ? "" : i >= desktop ? "hidden" : i >= phone ? "max-md:hidden" : "");
  return (
    <div>
      <ul id={id} className={`divide-y divide-border ${tiles ? "md:grid md:grid-cols-2 md:gap-4 md:divide-y-0 2xl:grid-cols-3" : ""}`}>
        {items.map(({ key, node }, i) => (
          <li key={key} className={`${hidden(i)} ${tiles ? "md:rounded-3xl md:border md:border-border md:bg-panel md:px-5 md:hover:border-foreground" : ""}`}>
            {node}
          </li>
        ))}
      </ul>
      {items.length > phone && (
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={id}
          className={`flex min-h-12 w-full items-center justify-center gap-1 text-sm font-bold hover:text-muted ${open ? "border-t border-border" : ""} ${items.length > desktop ? "" : "md:hidden"}`}
        >
          {open ? labels.less : labels.all}
          <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
      )}
    </div>
  );
}
