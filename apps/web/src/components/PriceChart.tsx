"use client";

import {
  CandlestickSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  HistogramSeries,
  type IChartApi,
  type MouseEventParams,
  type Time,
} from "lightweight-charts";
import { useEffect, useRef, useState } from "react";
import { chartTheme as t } from "@/lib/theme";
import type { Candle, MoveEvent } from "@/lib/types";

const RANGES = [
  { label: "1M", days: 21 },
  { label: "3M", days: 63 },
  { label: "6M", days: 126 },
  { label: "1Y", days: 252 },
  { label: "3Y", days: Infinity },
] as const;

type RangeLabel = (typeof RANGES)[number]["label"];

export function PriceChart({
  candles,
  events,
  selected,
  onSelect,
}: {
  candles: Candle[];
  events: MoveEvent[];
  selected: string | null;
  onSelect: (time: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const onSelectRef = useRef(onSelect);
  const [range, setRange] = useState<RangeLabel>("1Y");

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Build the chart once per data set.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: t.background },
        textColor: t.text,
        fontFamily: "inherit",
        attributionLogo: true,
      },
      grid: { vertLines: { color: t.grid }, horzLines: { color: t.grid } },
      rightPriceScale: { borderColor: t.border },
      timeScale: { borderColor: t.border },
      crosshair: { mode: 0 },
    });
    chartRef.current = chart;

    const price = chart.addSeries(CandlestickSeries, {
      upColor: t.up,
      downColor: t.down,
      borderVisible: false,
      wickUpColor: t.up,
      wickDownColor: t.down,
    });
    price.setData(candles.map(({ time, open, high, low, close }) => ({ time, open, high, low, close })));

    const volume = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "vol",
    });
    chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    volume.setData(
      candles.map((c) => ({ time: c.time, value: c.volume, color: c.close >= c.open ? t.upVolume : t.downVolume })),
    );

    createSeriesMarkers(
      price,
      [...events]
        .sort((a, b) => a.time.localeCompare(b.time))
        .map((e) => ({
          time: e.time,
          position: e.changePct >= 0 ? ("aboveBar" as const) : ("belowBar" as const),
          shape: e.changePct >= 0 ? ("arrowDown" as const) : ("arrowUp" as const),
          color: t.accent,
          text: `${e.changePct >= 0 ? "+" : ""}${e.changePct.toFixed(1)}%`,
        })),
    );

    const eventTimes = new Set(events.map((e) => e.time));
    const handleClick = (p: MouseEventParams<Time>) => {
      if (typeof p.time === "string" && eventTimes.has(p.time)) onSelectRef.current(p.time);
    };
    chart.subscribeClick(handleClick);

    return () => {
      chart.unsubscribeClick(handleClick);
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, events]);

  // Apply the chosen range.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const days = RANGES.find((r) => r.label === range)!.days;
    if (!Number.isFinite(days)) {
      chart.timeScale().fitContent();
    } else {
      chart.timeScale().setVisibleLogicalRange({ from: candles.length - days, to: candles.length - 1 });
    }
  }, [range, candles]);

  // Jump to a selected event if it is outside the visible range.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !selected) return;
    const idx = candles.findIndex((c) => c.time === selected);
    const vis = chart.timeScale().getVisibleLogicalRange();
    if (idx >= 0 && vis && (idx < vis.from || idx > vis.to)) {
      const half = Math.round((vis.to - vis.from) / 2);
      chart.timeScale().setVisibleLogicalRange({ from: idx - half, to: idx + half });
    }
  }, [selected, candles]);

  return (
    <div className="rounded-xl border border-border bg-panel">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="flex gap-1" role="group" aria-label="Chart range">
          {RANGES.map((r) => (
            <button
              key={r.label}
              onClick={() => setRange(r.label)}
              aria-pressed={range === r.label}
              className={`rounded px-2.5 py-1 text-xs font-semibold transition ${
                range === r.label ? "bg-panel-2 text-foreground" : "text-muted hover:text-foreground"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <span className="hidden text-xs text-faint sm:inline">
          <span className="text-accent">●</span> markers = big-move days · tap one to see why
        </span>
      </div>
      <div ref={box} className="h-[360px] w-full sm:h-[440px]" />
    </div>
  );
}
