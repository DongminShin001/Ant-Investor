"use client";

import { ColorType, createChart, LineSeries } from "lightweight-charts";
import { useEffect, useRef } from "react";
import { useChartColors } from "@/lib/chart-colors";

/** Two lines starting at 100: my index vs the S&P 500. */
export function IndexChart({ days, mine, market, intl }: { days: string[]; mine: number[]; market: number[]; intl: string }) {
  const box = useRef<HTMLDivElement>(null);
  const colors = useChartColors();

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
      grid: { vertLines: { visible: false }, horzLines: { color: colors.grid } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false },
      handleScroll: false,
      handleScale: false,
    });
    const m = chart.addSeries(LineSeries, { color: colors.text, lineWidth: 2, lineStyle: 2, priceLineVisible: false });
    m.setData(market.map((value, i) => ({ time: days[i], value })));
    const y = chart.addSeries(LineSeries, { color: colors.accent, lineWidth: 3, priceLineVisible: false });
    y.setData(mine.map((value, i) => ({ time: days[i], value })));
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [days, mine, market, colors, intl]);

  return <div ref={box} className="h-[260px] w-full sm:h-[320px]" />;
}
