// The US stocks and ETFs everyday (especially Korean) investors hold most, grouped for sign-up.
// Based on Korea Securities Depository holdings (Jan 2026) and recent net buying.
// Only tickers in the sample data can be picked until real data arrives.

export type UniverseGroup = "bigTech" | "ai" | "index" | "leveraged";

export interface UniverseItem {
  ticker: string;
  en: string;
  ko: string;
  group: UniverseGroup;
  /** Other names people type into search, in lower case. */
  aliases?: string[];
}

export const UNIVERSE: UniverseItem[] = [
  { ticker: "TSLA", en: "Tesla", ko: "테슬라", group: "bigTech" },
  { ticker: "GOOGL", en: "Alphabet", ko: "알파벳", group: "bigTech", aliases: ["google", "구글"] },
  { ticker: "AAPL", en: "Apple", ko: "애플", group: "bigTech" },
  { ticker: "MSFT", en: "Microsoft", ko: "마이크로소프트", group: "bigTech", aliases: ["마소"] },
  { ticker: "AMZN", en: "Amazon", ko: "아마존", group: "bigTech" },
  { ticker: "META", en: "Meta", ko: "메타", group: "bigTech", aliases: ["facebook", "페이스북"] },
  { ticker: "NVDA", en: "NVIDIA", ko: "엔비디아", group: "ai" },
  { ticker: "PLTR", en: "Palantir", ko: "팔란티어", group: "ai" },
  { ticker: "AVGO", en: "Broadcom", ko: "브로드컴", group: "ai" },
  { ticker: "TSM", en: "TSMC", ko: "TSMC", group: "ai" },
  { ticker: "AMD", en: "AMD", ko: "AMD", group: "ai" },
  { ticker: "MU", en: "Micron", ko: "마이크론", group: "ai" },
  { ticker: "IONQ", en: "IonQ", ko: "아이온큐", group: "ai" },
  { ticker: "VOO", en: "S&P 500", ko: "S&P 500", group: "index" },
  { ticker: "QQQ", en: "Nasdaq 100", ko: "나스닥 100", group: "index" },
  { ticker: "SPY", en: "S&P 500", ko: "S&P 500", group: "index" },
  { ticker: "QQQM", en: "Nasdaq 100", ko: "나스닥 100", group: "index" },
  { ticker: "SCHD", en: "Dividend", ko: "배당", group: "index" },
  { ticker: "SGOV", en: "Short-term Treasuries", ko: "단기 국채", group: "index" },
  { ticker: "SOXL", en: "Chips 3×", ko: "반도체 3배", group: "leveraged" },
  { ticker: "TQQQ", en: "Nasdaq 3×", ko: "나스닥 3배", group: "leveraged" },
  { ticker: "QLD", en: "Nasdaq 2×", ko: "나스닥 2배", group: "leveraged" },
  { ticker: "TSLL", en: "Tesla 2×", ko: "테슬라 2배", group: "leveraged" },
];

export const UNIVERSE_GROUPS: UniverseGroup[] = ["bigTech", "ai", "index", "leveraged"];

const BY_TICKER = new Map(UNIVERSE.map((u) => [u.ticker, u]));

/** Does a stock match what someone typed? English, Korean and nicknames work in both languages. */
export function matchesStock(item: { ticker: string; name: string }, typed: string): boolean {
  // Phones may send Korean as separate letters (NFD), and "마이크로 소프트" should match too.
  const clean = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, "");
  const query = clean(typed);
  const known = BY_TICKER.get(item.ticker);
  const names = [item.ticker, item.name, ...(known ? [known.en, known.ko, ...(known.aliases ?? [])] : [])];
  return names.some((n) => clean(n).includes(query));
}

/** The company name in the reader's language. */
export const stockName = (item: { ticker: string; name: string }, locale: string): string =>
  (locale === "ko" && BY_TICKER.get(item.ticker)?.ko) || item.name;
