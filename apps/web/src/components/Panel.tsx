"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

/** A side panel. On a phone it is one line that opens with a tap; on wider screens always open. */
export function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const hide = open ? "" : "max-md:hidden";
  return (
    <section className="rounded-3xl border border-border bg-panel px-5 py-2 md:p-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="min-w-0 flex-1 text-[17px] font-bold">
          <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className="flex min-h-12 w-full items-center justify-between gap-2 text-left md:hidden">
            {title}
            <ChevronDown className={`h-5 w-5 shrink-0 text-faint transition ${open ? "rotate-180" : ""}`} aria-hidden />
          </button>
          <span className="max-md:hidden">{title}</span>
        </h3>
        {action && <div className="max-md:hidden">{action}</div>}
      </div>
      <div id={id} className={`space-y-4 pb-3 pt-2 md:pb-0 md:pt-4 ${hide}`}>
        {children}
        {action && <div className="md:hidden">{action}</div>}
      </div>
    </section>
  );
}
