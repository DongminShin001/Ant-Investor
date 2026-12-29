"use client";

import { useSyncExternalStore } from "react";

const NY = "America/New_York";
const noop = () => () => {};

/** The reader's time zone (null during server render, which doesn't know it). */
function useZone(): string | null {
  return useSyncExternalStore(
    noop,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => null,
  );
}

/** An event time in the reader's own time zone, with New York (market) time next to it. */
export function LocalTime({ iso, intl, nyLabel, withDay = true }: { iso: string; intl: string; nyLabel: string; withDay?: boolean }) {
  const zone = useZone();
  const d = new Date(iso);
  const ny = d.toLocaleTimeString(intl, { hour: "numeric", minute: "2-digit", timeZone: NY });
  if (zone === null) return <span>{nyLabel.replace("{time}", ny)}</span>;

  const local = d.toLocaleString(intl, { ...(withDay ? { weekday: "short" } : {}), hour: "numeric", minute: "2-digit", timeZone: zone });
  if (zone === NY) return <span>{local}</span>;
  return (
    <span>
      {local} · {nyLabel.replace("{time}", ny)}
    </span>
  );
}

/** Month and day (in the reader's zone) for the calendar's day badge. */
export function LocalDay({ iso, intl }: { iso: string; intl: string }) {
  const zone = useZone() ?? NY;
  const d = new Date(iso);
  return (
    <>
      <span className="text-[11px] font-medium">{d.toLocaleDateString(intl, { month: "short", timeZone: zone })}</span>
      <span>{d.toLocaleDateString(intl, { day: "numeric", timeZone: zone })}</span>
    </>
  );
}

const everyMinute = (tick: () => void) => {
  const id = setInterval(tick, 60_000);
  return () => clearInterval(id);
};

/** When a report comes out. Once that time has passed it says so, until our next update.
 * Sample dates are always past, so they come without `due`. */
export function DueTime({ due, ...time }: { iso: string; intl: string; nyLabel: string; due?: string }) {
  const passed = useSyncExternalStore(everyMinute, () => Date.now() >= Date.parse(time.iso), () => false);
  return due && passed ? <span className="font-bold text-accent">{due}</span> : <LocalTime {...time} />;
}
