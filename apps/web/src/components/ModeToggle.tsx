"use client";

export type Mode = "easy" | "advanced";

export interface ModeLabels {
  easy: string;
  advanced: string;
  viewMode: string;
}

export function ModeToggle({ mode, onChange, labels }: { mode: Mode; onChange: (m: Mode) => void; labels: ModeLabels }) {
  return (
    <div role="radiogroup" aria-label={labels.viewMode} className="flex rounded-full bg-panel-2 p-1 text-sm">
      {(["easy", "advanced"] as const).map((m) => (
        <button
          key={m}
          role="radio"
          aria-checked={mode === m}
          onClick={() => onChange(m)}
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
