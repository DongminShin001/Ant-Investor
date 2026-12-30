// Puts the separate stock pieces together into what the stock cards and pages need.
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { MoveEvent } from "@/lib/types";
import { getContent, getPiece } from "./index";

/** One card per stock, for lists. Stocks without a price or signals yet are left out. */
export async function getStockCards(dict: Dictionary, only?: string) {
  const [tickers, prices, why, moveType, weather, valueCheck] = await Promise.all([
    getContent("tickers"),
    getPiece("stockPrices", only),
    getContent("stockWhy", only),
    getContent("stockMoveType", only),
    getContent("stockWeather", only),
    getContent("stockValue", only),
  ]);
  return (tickers ?? []).flatMap(({ ticker, name, sector, noHealth }) => {
    const price = prices?.value[ticker];
    const move = moveType?.[ticker]?.[0];
    const big = weather?.[ticker];
    if (!prices || !price || !move || !big || (only && ticker !== only)) return [];
    // Only an explanation of this very day counts; an older one would explain another move.
    const today = why?.[ticker]?.find((w) => w.time === move.time);
    return [
      {
        ticker,
        name,
        sector: dict.sectors[sector],
        noHealth: noHealth ?? null,
        ...price,
        easy: today?.easy ?? dict.stock.whyPending,
        advanced: today?.advanced ?? dict.stock.whyPending,
        kind: move.kind,
        /** Where today's reason comes from, or null while there is no explanation yet. */
        basis: today?.basis ?? null,
        trend: big.trend,
        value: valueCheck?.[ticker]?.level ?? null,
        updatedAt: prices.updatedAt,
      },
    ];
  });
}

export type CardData = Awaited<ReturnType<typeof getStockCards>>[number];

/** Everything the stock page shows, or undefined for a ticker without prices (yet). */
export async function getStock(tickerInUrl: string, dict: Dictionary) {
  const ticker = tickerInUrl.toUpperCase();
  const [[card], history, why, moveType, weather, valueCheck, health, filings, corrections] = await Promise.all([
    getStockCards(dict, ticker),
    getContent("stockHistory", ticker),
    getContent("stockWhy", ticker),
    getContent("stockMoveType", ticker),
    getContent("stockWeather", ticker),
    getContent("stockValue", ticker),
    getContent("stockHealth", ticker),
    getContent("stockFilings", ticker),
    getContent("corrections"),
  ]);
  const candles = history?.[ticker];
  const moves = moveType?.[ticker];
  const big = weather?.[ticker];
  if (!card || !candles?.length || !moves || !big) return undefined;
  // Matched by date, so an explanation can never land on another day's move.
  const words = new Map(why?.[ticker]?.map((w) => [w.time, w]));
  const events: MoveEvent[] = moves.flatMap((m) => {
    const w = words.get(m.time);
    return w ? [{ ...m, ...w }] : [];
  });
  const today = { headline: null, headlineSource: null, basis: null, ...moves[0], ...words.get(moves[0].time) };
  return {
    ...card,
    candles,
    events,
    today,
    big,
    valueCheck: valueCheck?.[ticker] ?? null,
    health: health?.[ticker] ?? null,
    filings: filings?.[ticker] ?? null,
    /** Replaced explanations by day. */
    corrections: new Map(corrections?.filter((c) => c.ticker === ticker).map((c) => [c.time, c])),
  };
}

/** Daily closes for every stock plus the S&P 500, for "My index". */
export async function getIndexData() {
  const [tickers, history, market] = await Promise.all([
    getContent("tickers"),
    getContent("stockHistory"),
    getContent("marketHistory"),
  ]);
  if (!tickers || !history || !market) return null;
  return {
    days: market.days,
    benchmark: market.closes,
    stocks: tickers.flatMap(({ ticker, name }) => {
      const closes = alignCloses(market.days, history[ticker] ?? []);
      return closes ? [{ ticker, name, closes }] : [];
    }),
  };
}

export type IndexData = NonNullable<Awaited<ReturnType<typeof getIndexData>>>;

/** One close per market day; a missing day keeps the close before it. Null if the stock is younger than the period. */
function alignCloses(days: string[], candles: { time: string; close: number }[]): number[] | null {
  const byDay = new Map(candles.map((c) => [c.time, c.close]));
  const closes: number[] = [];
  for (const day of days) {
    const close = byDay.get(day) ?? closes[closes.length - 1];
    if (close === undefined) return null;
    closes.push(close);
  }
  return closes;
}
