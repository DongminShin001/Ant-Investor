"use client";

import { useEffect, useState } from "react";

function format(iso: string, now: number, intl: string): string {
  const mins = Math.round((new Date(iso).getTime() - now) / 60000);
  const rtf = new Intl.RelativeTimeFormat(intl, { numeric: "auto" });
  if (Math.abs(mins) < 60) return rtf.format(mins, "minute");
  if (Math.abs(mins) < 60 * 24) return rtf.format(Math.round(mins / 60), "hour");
  return new Date(iso).toLocaleDateString(intl, { month: "short", day: "numeric" });
}

/** "Delayed · 12 min ago" in the reader's language. Computed after mount so server and client HTML match. */
export function UpdatedAgo({ iso, intl, prefix }: { iso: string; intl: string; prefix?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="text-xs text-faint">
      {prefix ? `${prefix} · ` : ""}
      {now === null ? "…" : format(iso, now, intl)}
    </span>
  );
}
