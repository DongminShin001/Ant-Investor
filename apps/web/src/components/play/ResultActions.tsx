"use client";

import { Check, RotateCcw, Share2 } from "lucide-react";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";

/** Share (phone share sheet, or copy on desktop) and "take it again". */
export function ResultActions({
  text,
  path,
  shareLabel,
  onRetake,
  labels,
}: {
  text: string;
  /** Page to share, when it is not the one being viewed. */
  path?: string;
  shareLabel?: string;
  onRetake?: () => void;
  labels: Dictionary["play"]["result"];
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  const share = async () => {
    const url = path ? new URL(path, window.location.origin).href : window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
        return;
      } catch (e) {
        // Closing the share sheet is not an error; anything else falls back to copying.
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={share}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-accent-bg px-4 font-bold text-on-accent"
        >
          {status === "copied" ? <Check className="h-5 w-5" aria-hidden /> : <Share2 className="h-5 w-5" aria-hidden />}
          {status === "copied" ? labels.copied : (shareLabel ?? labels.share)}
        </button>
        {onRetake && (
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-border bg-panel px-4 font-bold"
          >
            <RotateCcw className="h-5 w-5" aria-hidden />
            {labels.retake}
          </button>
        )}
      </div>
      <p role="status" className="text-sm text-muted">
        {status === "failed" && labels.shareFailed}
        {status === "copied" && <span className="sr-only">{labels.copied}</span>}
      </p>
    </div>
  );
}
