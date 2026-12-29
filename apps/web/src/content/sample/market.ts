// Sample numbers for the market side of the app. The words are in ./text.*.ts.
import type { Content } from "../types";

export const sampleMarket = {
  indices: [
    { key: "spy", value: 681.24, changePct: 0.42 },
    { key: "qqq", value: 621.35, changePct: 0.81 },
    { key: "dia", value: 472.2, changePct: -0.12 },
    { key: "iwm", value: 238.86, changePct: -0.35 },
    { key: "vix", value: 14.8, changePct: -3.1 },
    { key: "us10y", value: 4.12, changePct: 0.9 },
    { key: "gold", value: 2715.3, changePct: 0.3 },
    { key: "oil", value: 68.9, changePct: -1.4 },
    { key: "usdkrw", value: 1455.2, changePct: -0.48 },
  ],
  marketWeather: { date: "2026-12-11", trend: "up", aboveMa200: true, monthsOnSide: 7 },
  marketHeadlines: {
    day: "2026-12-11",
    items: [
      { title: "Inflation report due Tuesday, a day before the Fed decides on rates", source: "Sample News", url: "https://example.com/", publishedAt: "2026-12-11T14:00:00Z" },
      { title: "Retail sales grew less than economists expected in November", source: "Sample News", url: "https://example.com/", publishedAt: "2026-12-11T13:40:00Z" },
    ],
  },
  mood: {
    date: "2026-12-09",
    score: 64,
    weekAgo: 58,
    stress: -1.42,
    parts: [
      { key: "credit", value: -0.61 },
      { key: "stocks", value: -0.38 },
      { key: "safeAssets", value: 0.12 },
      { key: "funding", value: -0.2 },
      { key: "swings", value: -0.35 },
    ],
  },

  numbers: [
    { key: "cpi", category: "prices", value: "2.7%", previous: "2.6%", next: "2026-12-15T13:30:00Z", event: "cpi" },
    { key: "coreCpi", category: "prices", value: "3.0%", previous: "3.0%", next: "2026-12-15T13:30:00Z", event: "cpi" },
    { key: "fed", category: "rates", value: "3.75–4.00%", previous: "3.75–4.00%", next: "2026-12-16T19:00:00Z", event: "fed" },
    { key: "t10", category: "rates", value: "4.12%", previous: "4.08%", next: null },
    { key: "jobs", category: "jobs", value: "4.2%", previous: "4.1%", next: "2027-01-08T13:30:00Z", event: "jobs" },
    { key: "payrolls", category: "jobs", value: "+150K", previous: "+120K", next: "2027-01-08T13:30:00Z", event: "jobs" },
    { key: "sentiment", category: "economy", value: "53.3", previous: "51.0", next: "2026-12-18T15:00:00Z" },
    { key: "vix", category: "market", value: "14.80", previous: "15.28", next: null },
    { key: "usdkrw", category: "market", value: "1,455", previous: "1,462", next: null },
  ],

  // The sample "today" is Friday 2026-12-11, so next week's events are still upcoming.
  calendar: [
    {
      key: "cpi", impact: "high", next: "2026-12-15T13:30:00Z",
      last: { date: "2026-11-12T13:30:00Z", results: [{ number: "cpi", value: "2.7%", before: "2.6%" }, { number: "coreCpi", value: "3.0%", before: "3.0%" }] },
    },
    { key: "fed", impact: "high", next: "2026-12-16T19:00:00Z", last: { date: "2026-10-28T18:00:00Z", results: [{ number: "fed", value: "3.75–4.00%", before: "3.75–4.00%" }] } },
    { key: "retail", impact: "medium", next: "2026-12-17T13:30:00Z", last: { date: "2026-11-17T13:30:00Z", results: [] } },
    { key: "gdp", impact: "medium", next: "2026-12-23T13:30:00Z", last: { date: "2026-11-25T13:30:00Z", results: [] } },
    { key: "spending", impact: "medium", next: "2026-12-23T13:30:00Z", last: { date: "2026-11-25T13:30:00Z", results: [] } },
    {
      key: "jobs", impact: "high", next: "2027-01-08T13:30:00Z",
      last: { date: "2026-12-04T13:30:00Z", results: [{ number: "jobs", value: "4.2%", before: "4.1%" }, { number: "payrolls", value: "+150K", before: "+120K" }] },
    },
  ],

  weekMoves: {
    start: "2026-12-07",
    days: [
      { date: "2026-12-07", pct: 0.2 },
      { date: "2026-12-08", pct: 0.6 },
      { date: "2026-12-09", pct: -0.3 },
      { date: "2026-12-10", pct: 0.1 },
      { date: "2026-12-11", pct: 0.42 },
    ],
    lastWeek: { start: "2026-11-30", pct: 1.2, trend: "up" },
  },
  monthMoves: [
    { month: "2026-12", pct: 1.5, trend: "up" },
    { month: "2026-11", pct: 2.8, trend: "up" },
    { month: "2026-10", pct: -3.1, trend: "side" },
    { month: "2026-09", pct: 1.9, trend: "up" },
  ],
  yearMove: { year: 2026, pct: 14.1, trend: "up" },

  // Set active to true to preview the home page's storm banner.
  bigMove: { active: false, date: "2026-03-09", sp500Pct: -4.2, fromPeakPct: -11.8, from: "up", to: "side" },

  // No jobs run behind the sample data, and /status says so.
  dataStatus: { jobs: [], problems: [] },
} satisfies Partial<Content>;
