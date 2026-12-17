// The US stocks and ETFs everyday (especially Korean) investors hold most, grouped for sign-up.
// Based on Korea Securities Depository holdings (Jan 2026) and recent net buying.
// Only tickers in the sample data can be picked until real data arrives.

export type UniverseGroup = "bigTech" | "ai" | "index" | "leveraged";

export interface UniverseItem {
  ticker: string;
  en: string;
  ko: string;
  group: UniverseGroup;
}

export const UNIVERSE: UniverseItem[] = [
  { ticker: "TSLA", en: "Tesla", ko: "테슬라", group: "bigTech" },
  { ticker: "GOOGL", en: "Alphabet", ko: "알파벳", group: "bigTech" },
  { ticker: "AAPL", en: "Apple", ko: "애플", group: "bigTech" },
  { ticker: "MSFT", en: "Microsoft", ko: "마이크로소프트", group: "bigTech" },
  { ticker: "AMZN", en: "Amazon", ko: "아마존", group: "bigTech" },
  { ticker: "META", en: "Meta", ko: "메타", group: "bigTech" },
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
