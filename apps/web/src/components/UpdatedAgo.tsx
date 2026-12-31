"use client";

import { Clock } from "lucide-react";
import { useEffect, useState } from "react";

/** Data older than this is flagged as possibly out of date. A long weekend takes 96 hours. */
const STALE_HOURS = 100;

const day = (iso: string, intl: string, timeZone?: string) => new Date(iso).toLocaleDateString(intl, { month: "short", day: "numeric", timeZone });

function format(iso: string, now: number, intl: string): string {
  const mins = Math.round((new Date(iso).getTime() - now) / 60000);
  const rtf = new Intl.RelativeTimeFormat(intl, { numeric: "auto" });
  if (Math.abs(mins) < 60) return rtf.format(mins, "minute");
  if (Math.abs(mins) < 60 * 24) return rtf.format(Math.round(mins / 60), "hour");
  return day(iso, intl);
}

/**
 * "Delayed · 12 min ago" in the reader's language, with a warning when data is stale.
 * Starts as the date (New York) and becomes the age after mount, so server and client HTML match. Sample data never warns.
 */
export function UpdatedAgo({
  iso,
  intl,
  prefix,
  staleLabel,
}: {
  iso: string;
  intl: string;
  prefix?: string;
  /** Pass to enable the stale warning (real data only). */
  staleLabel?: string;
}) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);
  const stale = staleLabel && now !== null && now - new Date(iso).getTime() > STALE_HOURS * 3_600_000;
  return (
    <span className={`inline-flex items-center gap-1 text-xs ${stale ? "text-alert" : "text-faint"}`}>
      <Clock className="h-3 w-3" aria-hidden />
      {prefix ? `${prefix} · ` : ""}
      {now === null ? day(iso, intl, "America/New_York") : format(iso, now, intl)}
      {stale ? ` · ${staleLabel}` : ""}
    </span>
  );
}
