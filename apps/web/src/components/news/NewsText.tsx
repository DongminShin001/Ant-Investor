"use client";

import { useState } from "react";
import { ModeToggle, type Mode, type ModeLabels } from "../ModeToggle";

/** One day's news text with the Easy / Advanced switch. */
export function NewsText({ easy, advanced, labels }: { easy: string; advanced: string; labels: ModeLabels }) {
  const [mode, setMode] = useState<Mode>("easy");
  return (
    <div className="space-y-4">
      <p className={mode === "easy" ? "text-xl font-bold leading-snug sm:text-2xl" : "text-base leading-relaxed sm:text-lg"}>
        {mode === "easy" ? easy : advanced}
      </p>
      <div className="flex">
        <ModeToggle mode={mode} onChange={setMode} labels={labels} />
      </div>
    </div>
  );
}
