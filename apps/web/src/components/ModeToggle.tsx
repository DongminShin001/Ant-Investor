"use client";

import type { Dictionary } from "@/i18n/dictionaries/en";
import { setViewMode, useViewMode } from "@/lib/view-mode";

export type ModeLabels = Pick<Dictionary["common"], "easy" | "advanced" | "viewMode">;

/** The Easy / Advanced switch. It changes the whole site, wherever it is shown. */
export function ModeToggle({ labels }: { labels: ModeLabels }) {
  const mode = useViewMode();
  return (
    <div role="radiogroup" aria-label={labels.viewMode} className="flex w-fit rounded-full bg-panel-2 p-1 text-sm">
      {(["easy", "advanced"] as const).map((m) => (
        <button
          key={m}
          role="radio"
          aria-checked={mode === m}
          onClick={() => setViewMode(m)}
          className={`min-h-9 rounded-full px-3.5 font-bold transition ${
            mode === m ? "bg-panel text-foreground" : "text-muted hover:text-foreground"
          }`}
        >
          {labels[m]}
        </button>
      ))}
    </div>
  );
}
