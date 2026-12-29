// The "big numbers to know" and calendar events the site has a place for. Fixed lists:
// adding one also needs a name in the dictionaries. Values come from src/content.
export const NUMBER_KEYS = ["cpi", "coreCpi", "fed", "t10", "jobs", "payrolls", "sentiment", "vix", "usdkrw"] as const;
export type NumberKey = (typeof NUMBER_KEYS)[number];

export const NUMBER_CATEGORIES = ["prices", "rates", "jobs", "economy", "market"] as const;
export type NumberCategory = (typeof NUMBER_CATEGORIES)[number];

export const CALENDAR_KEYS = ["cpi", "jobs", "fed", "retail", "gdp", "spending"] as const;
export type CalendarKey = (typeof CALENDAR_KEYS)[number];

/** The agency's own page with the latest result, and its schedule. */
export const OFFICIAL_PAGES: Record<CalendarKey, { result: string; schedule: string }> = {
  cpi: { result: "https://www.bls.gov/news.release/cpi.nr0.htm", schedule: "https://www.bls.gov/schedule/news_release/cpi.htm" },
  jobs: { result: "https://www.bls.gov/news.release/empsit.nr0.htm", schedule: "https://www.bls.gov/schedule/news_release/empsit.htm" },
  fed: { result: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm", schedule: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" },
  retail: { result: "https://www.census.gov/retail/sales.html", schedule: "https://www.census.gov/retail/release_schedule.html" },
  gdp: { result: "https://www.bea.gov/data/gdp/gross-domestic-product", schedule: "https://www.bea.gov/news/schedule" },
  spending: { result: "https://www.bea.gov/data/income-saving/personal-income", schedule: "https://www.bea.gov/news/schedule" },
};

export const DEFAULT_PINS: NumberKey[] = ["cpi", "fed", "jobs", "t10"];
export const MAX_PINS = 4;

/** Numbers that move every trading day; the others change only when a report comes out. */
export const DAILY_NUMBERS: readonly NumberKey[] = ["t10", "vix", "usdkrw"];

/** The three indices the home page shows; the rest live under "big numbers". */
export const HOME_INDEX_KEYS = ["spy", "qqq", "dia"] as const;
