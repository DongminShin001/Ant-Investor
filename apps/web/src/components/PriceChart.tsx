"use client";

import {
  AreaSeries,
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
import { useViewMode } from "@/lib/view-mode";
import { useChartColors, withAlpha } from "@/lib/chart-colors";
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
  intl,
  hint,
  rangeLabel,
  rangeNames,
}: {
  candles: Candle[];
  events: MoveEvent[];
  selected: string | null;
  onSelect: (time: string) => void;
  intl: string;
  hint: string;
  rangeLabel: string;
  /** One name per entry in RANGES. */
  rangeNames: string[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const onSelectRef = useRef(onSelect);
  const [range, setRange] = useState<RangeLabel>("1Y");
  const colors = useChartColors();
  const easy = useViewMode() === "easy";

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Build the chart; rebuilt when data, theme colors or the view mode change.
  // Easy is one line of closing prices; Advanced has candles and trading volume.
  useEffect(() => {
    const el = box.current;
    if (!el || !colors) return;
    const chart = createChart(el, {
      autoSize: true,
      localization: { locale: intl },
      layout: {
        background: { type: ColorType.Solid, color: colors.background },
        textColor: colors.text,
        fontFamily: "inherit",
        attributionLogo: true,
      },
      grid: { vertLines: { color: colors.grid }, horzLines: { color: colors.grid } },
      rightPriceScale: { borderColor: colors.border },
      timeScale: { borderColor: colors.border },
      crosshair: { mode: 0 },
    });
    chartRef.current = chart;

    let price;
    if (easy) {
      price = chart.addSeries(AreaSeries, {
        lineColor: colors.accent,
        lineWidth: 2,
        topColor: withAlpha(colors.accent, 0.2),
        bottomColor: withAlpha(colors.accent, 0),
        priceLineVisible: false,
      });
      price.setData(candles.map(({ time, close }) => ({ time, value: close })));
    } else {
      price = chart.addSeries(CandlestickSeries, {
        upColor: colors.up,
        downColor: colors.down,
        borderVisible: false,
        wickUpColor: colors.up,
        wickDownColor: colors.down,
      });
      price.setData(candles.map(({ time, open, high, low, close }) => ({ time, open, high, low, close })));

      const volume = chart.addSeries(HistogramSeries, { priceFormat: { type: "volume" }, priceScaleId: "vol" });
      chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      volume.setData(
        candles.map((c) => ({
          time: c.time,
          value: c.volume,
          color: withAlpha(c.close >= c.open ? colors.up : colors.down, 0.35),
        })),
      );
    }

    createSeriesMarkers(
      price,
      [...events]
        .sort((a, b) => a.time.localeCompare(b.time))
        .map((e) => ({
          time: e.time,
          position: e.changePct >= 0 ? ("aboveBar" as const) : ("belowBar" as const),
          shape: e.changePct >= 0 ? ("arrowDown" as const) : ("arrowUp" as const),
          color: colors.accent,
          size: 1.4,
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
  }, [candles, events, colors, intl, easy]);

  // Apply the chosen range (also after a rebuild).
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const days = RANGES.find((r) => r.label === range)!.days;
    if (!Number.isFinite(days)) chart.timeScale().fitContent();
    else chart.timeScale().setVisibleLogicalRange({ from: candles.length - days, to: candles.length - 1 });
  }, [range, candles, colors, easy]);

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
    <div className="flex flex-col overflow-hidden rounded-3xl border border-border bg-panel">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex gap-1 rounded-full bg-panel-2 p-1" role="group" aria-label={rangeLabel}>
          {RANGES.map((r, i) => (
            <button
              key={r.label}
              onClick={() => setRange(r.label)}
              aria-pressed={range === r.label}
              className={`num min-h-9 rounded-full px-3 text-xs font-bold transition ${
                range === r.label ? "bg-panel text-foreground" : "text-muted hover:text-foreground"
              }`}
            >
              {rangeNames[i]}
            </button>
          ))}
        </div>
        <span className="hidden text-xs text-faint sm:inline">{hint}</span>
      </div>
      <div ref={box} className="min-h-[300px] w-full flex-1 sm:min-h-[460px]" />
    </div>
  );
}
