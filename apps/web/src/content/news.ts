// The day's news per stock, for the pages of a site without prices (SHOW_PRICES=off).
import type { Locale } from "@/i18n/config";
import { stockName } from "@/lib/universe";
import { getContent, getPiece } from "./index";
import type { DayHeadlines } from "./types";

const byImportance = (c: { text: unknown; headline: unknown }) => (c.text ? 0 : c.headline ? 1 : 2);

/** One card per stock, stocks in the news first. */
export async function getNewsCards(locale: Locale) {
  const [tickers, headlines, news] = await Promise.all([getContent("tickers"), getPiece("stockHeadlines"), getContent("stockNews")]);
  return (tickers ?? [])
    .map((t) => {
      const latest = headlines?.value[t.ticker];
      const written = news?.[t.ticker]?.[0];
      // An older text must not pass for the latest news.
      const text = written && (!latest || written.time >= latest.day) ? written : null;
      return {
        ticker: t.ticker,
        name: stockName(t, locale),
        /** The market day this is about, or null when we have never read the news. */
        day: text?.time ?? latest?.day ?? null,
        text: text && { easy: text.easy, advanced: text.advanced, basis: text.basis },
        headline: latest?.items[0] ?? null,
      };
    })
    .sort((a, b) => byImportance(a) - byImportance(b));
}

export type NewsCard = Awaited<ReturnType<typeof getNewsCards>>[number];

/** Is there enough on a stock's page for a search engine? An almost empty page helps nobody. */
export const hasContent = (s: { texts?: unknown[]; headlines?: DayHeadlines | null; health?: unknown; filings?: unknown[] | null }) =>
  Boolean(s.texts?.length || s.headlines?.items.length || s.health || s.filings?.length);

/** Everything the stock page shows without prices, or undefined for a ticker we don't cover. */
export async function getStockNews(tickerInUrl: string, locale: Locale) {
  const ticker = tickerInUrl.toUpperCase();
  const [tickers, headlines, news, filings, health, corrections] = await Promise.all([
    getContent("tickers"),
    getPiece("stockHeadlines", ticker),
    getContent("stockNews", ticker),
    getContent("stockFilings", ticker),
    getContent("stockHealth", ticker),
    getContent("corrections"),
  ]);
  const stock = tickers?.find((t) => t.ticker === ticker);
  if (!stock) return undefined;
  const day = headlines?.value[ticker];
  const texts = news?.[ticker] ?? [];
  const today = texts[0] && (!day || texts[0].time >= day.day) ? texts[0] : null;
  return {
    ticker,
    name: stockName(stock, locale),
    sector: stock.sector,
    noHealth: stock.noHealth ?? null,
    texts,
    today,
    earlier: today ? texts.slice(1) : texts,
    headlines: day ?? null,
    checkedAt: (day && headlines?.updatedAt) ?? null,
    filings: filings?.[ticker] ?? null,
    health: health?.[ticker] ?? null,
    /** Replaced texts by day. */
    corrections: new Map(corrections?.filter((c) => c.ticker === ticker).map((c) => [c.time, c])),
  };
}
