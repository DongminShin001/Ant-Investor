"use client";

export type Mode = "easy" | "advanced";

export function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <div role="radiogroup" aria-label="View mode" className="flex rounded-lg border border-border bg-panel p-0.5 text-sm">
      {(["easy", "advanced"] as const).map((m) => (
        <button
          key={m}
          role="radio"
          aria-checked={mode === m}
          onClick={() => onChange(m)}
          className={`rounded-md px-3 py-1 capitalize transition ${
            mode === m ? "bg-panel-2 font-semibold text-foreground" : "text-muted hover:text-foreground"
          }`}
        >
          {m}
        </button>
      ))}
    </div>
  );
}
