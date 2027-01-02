// Locale-aware number and date formatting (built-in Intl, no library).

export const fmtUsd = (n: number, intl: string) =>
  new Intl.NumberFormat(intl, { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" }).format(n);

/** Whole dollars: $66. */
export const fmtUsdWhole = (n: number, intl: string) =>
  new Intl.NumberFormat(intl, { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);

/** Large amounts such as yearly sales: $103.6B. */
export const fmtUsdShort = (n: number, intl: string) =>
  new Intl.NumberFormat(intl, { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", notation: "compact", maximumFractionDigits: 1 }).format(n);

export const fmtNum = (n: number, intl: string, digits = 2) =>
  new Intl.NumberFormat(intl, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);

export const fmtSignedPct = (n: number, intl: string, digits = 1) =>
  new Intl.NumberFormat(intl, {
    style: "percent",
    signDisplay: "exceptZero",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n / 100);

/** A trading day (YYYY-MM-DD) as a short localized date. */
export const fmtDay = (time: string, intl: string) =>
  new Date(`${time}T00:00:00Z`).toLocaleDateString(intl, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

/** The month of a day (YYYY-MM-DD): "Dec 2025". */
export const fmtMonth = (day: string, intl: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(intl, { month: "short", year: "numeric", timeZone: "UTC" });

/** An ISO time as weekday + time in US Eastern (market time). */
export const fmtMarketTime = (iso: string, intl: string) => {
  const d = new Date(iso);
  return {
    day: d.toLocaleDateString(intl, { weekday: "short", timeZone: "America/New_York" }),
    time: d.toLocaleTimeString(intl, { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }),
  };
};

/** The New York calendar day of an ISO time. */
export const fmtMarketDay = (iso: string, intl: string) =>
  new Date(iso).toLocaleDateString(intl, { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });
