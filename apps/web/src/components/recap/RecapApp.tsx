"use client";

import { Download, Share2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { useDiary } from "@/lib/diary";
import { RECAP_MIN, recapType, trackRecord, visible } from "@/lib/diary-model";
import { longestStreak } from "@/lib/market-days";
import { useDays, useToday } from "@/lib/streak";
import { pill, PRIMARY, SECONDARY } from "../account/controls";
import { CARD, drawCard } from "./draw-card";

export function RecapApp({
  locale,
  brand,
  t,
  moods,
}: {
  locale: string;
  brand: string;
  t: Dictionary["me"]["recap"];
  moods: Dictionary["me"]["diary"]["moods"];
}) {
  const all = useDiary();
  const days = useDays();
  const today = useToday();
  const [picked, setPicked] = useState<number | null>(null);
  const [showTicker, setShowTicker] = useState(false);
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  const thisYear = today ? Number(today.slice(0, 4)) : null;
  const years = [...new Set(visible(all).map((e) => Number(e.day.slice(0, 4))))].sort((a, b) => b - a);
  const ready = years.filter((y) => trackRecord(all, y).notes >= RECAP_MIN);
  // In January the finished year is the interesting one.
  const year = picked ?? ready[0] ?? thisYear;

  const r = year === null ? null : trackRecord(all, year);
  const enough = r !== null && r.notes >= RECAP_MIN;
  const type = r ? recapType(r) : "writer";
  const streak = longestStreak(new Set(days.filter((d) => d.startsWith(`${year}-`))));

  // The most telling lines first; zeros are left out.
  const stats: { value: string; label: string }[] = r
    ? [
        { value: String(r.notes), label: t.stats.notes },
        ...(streak > 1 ? [{ value: String(streak), label: t.stats.streak }] : []),
        ...(r.keptPct !== null ? [{ value: `${r.keptPct}%`, label: t.stats.kept }] : []),
        ...(r.scaredSells ? [{ value: String(r.scaredSells), label: t.stats.scaredSells }] : []),
        ...(r.fomoBuys ? [{ value: String(r.fomoBuys), label: t.stats.fomoBuys }] : []),
        ...(showTicker && r.topTicker ? [{ value: r.topTicker, label: t.stats.ticker }] : []),
        ...(r.topMood ? [{ value: moods[r.topMood], label: t.stats.mood }] : []),
        ...(r.stocks > 1 ? [{ value: String(r.stocks), label: t.stats.stocks }] : []),
      ].slice(0, 5)
    : [];

  const card = {
    brand,
    year: fmt(year === thisYear ? t.yearSoFar : t.year, { year: year ?? "" }),
    title: t.types[type].name,
    line: t.types[type].line,
    stats,
    footer: t.footer,
  };
  const key = JSON.stringify(card);

  useEffect(() => {
    if (!enough || !canvas.current) return;
    const el = canvas.current;
    let live = true;
    void drawCard(el, JSON.parse(key), () => live);
    return () => {
      live = false;
    };
  }, [enough, key]);

  if (!today || year === null || !r) return <div className="h-96 animate-pulse rounded-3xl bg-panel-2" />;

  if (!enough) {
    return (
      <section className="space-y-4 rounded-3xl border border-dashed border-border p-6 sm:p-8">
        <p className="text-[17px] leading-relaxed">{fmt(t.needMore, { year, n: r.notes })}</p>
        <Link href={`/${locale}/diary`} className={PRIMARY}>
          {t.write}
        </Link>
      </section>
    );
  }

  const toFile = () =>
    new Promise<File | null>((resolve) =>
      canvas.current
        ? canvas.current.toBlob((b) => resolve(b && new File([b], `ant-investor-${year}.png`, { type: "image/png" })), "image/png")
        : resolve(null),
    );

  const save = async (share: boolean) => {
    const file = await toFile();
    setFailed(!file);
    if (!file) return;
    if (share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <div className="space-y-5">
      {ready.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {ready.map((y) => (
            <button key={y} type="button" aria-pressed={y === year} onClick={() => setPicked(y)} className={`num ${pill(y === year)}`}>
              {y}
            </button>
          ))}
        </div>
      )}
      <canvas
        ref={canvas}
        width={CARD.width}
        height={CARD.height}
        role="img"
        aria-label={[card.year, card.title, card.line, ...stats.map((s) => `${s.value} ${s.label}`)].join(". ")}
        className="mx-auto block h-auto w-full max-w-md rounded-3xl"
      />
      <div className="mx-auto max-w-md space-y-4">
        {r.topTicker && (
          <label className="flex min-h-11 items-center gap-2.5 text-sm font-bold">
            <input type="checkbox" checked={showTicker} onChange={(e) => setShowTicker(e.target.checked)} className="h-5 w-5 accent-[var(--accent-bg)]" />
            {t.showTicker}
          </label>
        )}
        <div className="flex gap-2">
          <button type="button" onClick={() => save(true)} className={`${PRIMARY} flex-1`}>
            <Share2 className="h-5 w-5" aria-hidden /> {t.share}
          </button>
          <button type="button" onClick={() => save(false)} className={SECONDARY}>
            <Download className="h-4 w-4" aria-hidden /> {t.download}
          </button>
        </div>
        {failed && <p className="text-sm font-bold text-alert">{t.failed}</p>}
      </div>
    </div>
  );
}
