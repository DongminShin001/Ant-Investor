"use client";

import { Flag } from "lucide-react";
import { useId, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { createLocalStore } from "@/lib/local-store";
import { REPORT_NOTE_MAX, REPORT_REASONS, type Report, type ReportReason } from "@/lib/report";

const device = createLocalStore("ant-device", "", (raw) => (typeof raw === "string" ? raw : null));

function deviceId(): string {
  if (!device.get()) device.set(crypto.randomUUID());
  return device.get();
}

/** "This explanation looks wrong": a short form under an explanation. `open` is false in sample mode. */
export function ReportButton({
  ticker,
  day,
  locale,
  labels,
  open,
}: {
  ticker: string;
  day: string;
  locale: string;
  labels: Dictionary["trust"]["report"];
  open: boolean;
}) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const send = async () => {
    if (!reason) return;
    setState("sending");
    try {
      const report: Report = { ticker, day, locale, reason, note, device: deviceId() };
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(report),
      });
      setState(res.ok ? "sent" : "failed");
    } catch {
      setState("failed");
    }
  };

  if (state === "sent") {
    return (
      <p role="status" className="rounded-2xl bg-panel-2 px-4 py-3 text-sm">
        {labels.thanks}
      </p>
    );
  }

  return (
    <div>
      <button
        onClick={() => setShown(!shown)}
        aria-expanded={shown}
        aria-controls={id}
        className="inline-flex min-h-11 items-center gap-1.5 text-xs text-faint hover:text-foreground"
      >
        <Flag className="h-3.5 w-3.5" aria-hidden />
        {labels.open}
      </button>
      {shown && (
        <div id={id} className="rounded-2xl bg-panel-2 p-4 text-sm">
          {!open ? (
            <p>{labels.sample}</p>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void send();
              }}
            >
              <fieldset className="space-y-1">
                <legend className="font-bold">{labels.question}</legend>
                {REPORT_REASONS.map((r) => (
                  <label key={r} className="flex min-h-11 items-center gap-2.5">
                    <input
                      type="radio"
                      name={`${id}-reason`}
                      checked={reason === r}
                      onChange={() => setReason(r)}
                      className="h-4 w-4 accent-foreground"
                    />
                    {labels.reasons[r]}
                  </label>
                ))}
              </fieldset>
              <label className="block space-y-1.5">
                <span className="text-xs text-muted">{labels.note}</span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={REPORT_NOTE_MAX}
                  rows={3}
                  className="w-full rounded-xl border border-border bg-panel p-3 text-base"
                />
              </label>
              {state === "failed" && (
                <p role="alert" className="text-xs text-alert">
                  {labels.failed}
                </p>
              )}
              <button
                type="submit"
                disabled={!reason || state === "sending"}
                className="min-h-11 rounded-xl bg-ink px-5 font-bold text-on-ink disabled:opacity-40"
              >
                {state === "sending" ? labels.sending : labels.send}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
