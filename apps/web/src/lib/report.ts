// "This explanation looks wrong": what a reader can send. Shared by the button and the API.
export const REPORT_REASONS = ["cause", "number", "unclear", "language"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
export const REPORT_NOTE_MAX = 300;

export interface Report {
  ticker: string;
  day: string; // the explained day, YYYY-MM-DD
  locale: string;
  reason: ReportReason;
  note: string;
  /** Random id kept on the device, so one device counts once per explanation. Not linked to a person. */
  device: string;
}

/** A report from the outside world, or null when anything about it is off. */
export function parseReport(raw: unknown): Report | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { ticker, day, locale, reason, note, device } = raw as Record<string, unknown>;
  if (typeof ticker !== "string" || !/^[A-Z0-9.-]{1,12}$/.test(ticker)) return null;
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  if (typeof locale !== "string") return null;
  if (!REPORT_REASONS.includes(reason as ReportReason)) return null;
  if (typeof note !== "string" || note.length > REPORT_NOTE_MAX) return null;
  if (typeof device !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(device)) return null;
  return { ticker, day, locale, reason: reason as ReportReason, note: note.trim(), device };
}
