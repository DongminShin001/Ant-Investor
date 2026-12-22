// Puts the separate stock pieces together into what the stock cards and pages need.
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { MoveEvent } from "@/lib/types";
import { getContent, getPiece } from "./index";

/** One card per stock, for lists. */
export async function getStockCards(dict: Dictionary) {
  const [tickers, prices, why, moveType, weather, health] = await Promise.all([
    getContent("tickers"),
    getPiece("stockPrices"),
    getContent("stockWhy"),
    getContent("stockMoveType"),
    getContent("stockWeather"),
    getContent("stockHealth"),
  ]);
  return tickers.map(({ ticker, name, sector }) => {
    const today = why[ticker][0];
    return {
      ticker,
      name,
      sector: dict.sectors[sector],
      ...prices.value[ticker],
      easy: today.easy,
      advanced: today.advanced,
      kind: moveType[ticker][0].kind,
      /** Number of news sources behind today's explanation (0 = judged from the numbers). */
      sources: today.headline ? 1 : 0,
      trend: weather[ticker].trend,
      value: health[ticker].valueCheck.level,
      updatedAt: prices.updatedAt,
    };
  });
}

export type CardData = Awaited<ReturnType<typeof getStockCards>>[number];

/** Everything the stock page shows, or undefined for a ticker we don't cover. */
export async function getStock(ticker: string, dict: Dictionary) {
  const card = (await getStockCards(dict)).find((c) => c.ticker === ticker.toUpperCase());
  if (!card) return undefined;
  const [history, why, moveType, weather, health] = await Promise.all([
    getContent("stockHistory"),
    getContent("stockWhy"),
    getContent("stockMoveType"),
    getContent("stockWeather"),
    getContent("stockHealth"),
  ]);
  // Matched by date, so an explanation can never land on another day's move.
  const words = new Map(why[card.ticker].map((w) => [w.time, w]));
  const events: MoveEvent[] = moveType[card.ticker].flatMap((m) => {
    const w = words.get(m.time);
    return w ? [{ ...m, ...w }] : [];
  });
  return {
    ...card,
    candles: history[card.ticker],
    events,
    checks: moveType[card.ticker][0].checks,
    big: weather[card.ticker],
    ...health[card.ticker],
  };
}

/** Daily closes for every stock plus the S&P 500, for "My index". */
export async function getIndexData() {
  const [tickers, history, market] = await Promise.all([
    getContent("tickers"),
    getContent("stockHistory"),
    getContent("marketHistory"),
  ]);
  return {
    days: market.days,
    benchmark: market.closes,
    stocks: tickers.map(({ ticker, name }) => ({ ticker, name, closes: history[ticker].map((c) => c.close) })),
  };
}

export type IndexData = Awaited<ReturnType<typeof getIndexData>>;
