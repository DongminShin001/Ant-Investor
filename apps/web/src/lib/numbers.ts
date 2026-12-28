// The "big numbers to know" and calendar events the site has a place for. Fixed lists:
// adding one also needs a name in the dictionaries. Values come from src/content.
export const NUMBER_KEYS = ["cpi", "coreCpi", "fed", "t10", "jobs", "payrolls", "sentiment", "vix", "usdkrw"] as const;
export type NumberKey = (typeof NUMBER_KEYS)[number];

export const NUMBER_CATEGORIES = ["prices", "rates", "jobs", "economy", "market"] as const;
export type NumberCategory = (typeof NUMBER_CATEGORIES)[number];

export const CALENDAR_KEYS = ["cpi", "fed", "claims", "sentiment"] as const;
export type CalendarKey = (typeof CALENDAR_KEYS)[number];

export const DEFAULT_PINS: NumberKey[] = ["cpi", "fed", "jobs", "t10"];
export const MAX_PINS = 4;

/** Numbers that move every trading day; the others change only when a report comes out. */
export const DAILY_NUMBERS: readonly NumberKey[] = ["t10", "vix", "usdkrw"];

/** The three indices the home page shows; the rest live under "big numbers". */
export const HOME_INDEX_KEYS = ["spy", "qqq", "usdkrw"] as const;
