// Equal-weight basket math for "My index". Pure functions, shared by server and client.

/** Basket value over time, starting at 100 on `start` (each stock weighted equally). */
export function basketSeries(closesList: number[][], start: number): number[] {
  const n = closesList[0]?.length ?? 0;
  const out: number[] = [];
  for (let i = start; i < n; i++) {
    let sum = 0;
    for (const closes of closesList) sum += closes[i] / closes[start];
    out.push((sum / closesList.length) * 100);
  }
  return out;
}

export function normalize(values: number[], start: number): number[] {
  return values.slice(start).map((v) => (v / values[start]) * 100);
}

export const pctReturn = (series: number[]) => (series[series.length - 1] / series[0] - 1) * 100;

/** Invest `monthly` every ~21 trading days into a series; returns money in and value now. */
export function dollarCostAverage(series: number[], monthly: number) {
  let units = 0;
  let invested = 0;
  for (let i = 0; i < series.length; i += 21) {
    units += monthly / series[i];
    invested += monthly;
  }
  return { invested, worth: units * series[series.length - 1] };
}
