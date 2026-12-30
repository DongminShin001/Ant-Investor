// Counting visits without knowing who anyone is. The `ant-visit` cookie holds only dates: the week
// this browser first came and the last day it came. Our server reads it, adds one to a total and
// writes the new dates. No id exists, so visits cannot be tied together. Results: docs/VISITORS.md.
import { addDays } from "./market-days.ts";

export const VISIT_COOKIE = "ant-visit";
/** The longest browsers keep a cookie. */
export const VISIT_MAX_AGE = 400 * 86_400;

export interface Visit {
  firstWeek: string;
  step: "new" | "second" | "later";
  /** First visit since Monday. */
  newWeek: boolean;
  cookie: string;
}

const SHAPE = /^(\d{4}-\d{2}-\d{2})\.(\d{4}-\d{2}-\d{2})\.([01])$/;
const isDay = (d: string) => !Number.isNaN(Date.parse(d));

/** The day in New York, the same everywhere on the site. */
export const newYorkDay = (now: Date): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export const mondayOf = (day: string): string => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));

/** What to count for a visit today, or null when this browser was already counted today. */
export function nextVisit(cookie: string | undefined, today: string): Visit | null {
  const week = mondayOf(today);
  const [, firstWeek, lastDay, cameBack] = SHAPE.exec(cookie ?? "") ?? [];
  // A cookie that makes no sense was not written by us: start over.
  if (!firstWeek || !isDay(firstWeek) || !isDay(lastDay) || mondayOf(firstWeek) !== firstWeek || firstWeek > lastDay || lastDay > today)
    return { firstWeek: week, step: "new", newWeek: true, cookie: `${week}.${today}.0` };
  if (lastDay === today) return null;
  return {
    firstWeek,
    step: cameBack === "1" ? "later" : "second",
    newWeek: lastDay < week,
    cookie: `${firstWeek}.${today}.1`,
  };
}

/** Search engines and test tools are not visitors. */
export const isBot = (userAgent: string): boolean =>
  !userAgent || /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|monitor/i.test(userAgent);
