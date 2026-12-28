// Which days the US stock market is open, and streaks that only count those days.
// Weekends and market holidays never break a streak: resting is part of investing.
// Days are plain YYYY-MM-DD strings in the reader's own calendar.

const DAY_MS = 86_400_000;
const toMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => toDay(toMs(day) + n * DAY_MS);

/** Today (or any moment) as a day in the device's time zone. */
export function localDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const weekday = (day: string) => new Date(toMs(day)).getUTCDay(); // 0 = Sunday

/** The nth (1-based) given weekday of a month; n = -1 for the last one. */
function nth(year: number, month: number, dow: number, n: number): string {
  const day = (d: number) => toDay(Date.UTC(year, month - 1, d));
  if (n > 0) return day(1 + ((dow - weekday(day(1)) + 7) % 7) + (n - 1) * 7);
  const last = toDay(Date.UTC(year, month, 0));
  return addDays(last, -((weekday(last) - dow + 7) % 7));
}

/** Easter Sunday (Gregorian computus); the market closes on the Friday before. */
function easter(y: number): string {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return toDay(Date.UTC(y, Math.floor(n / 31) - 1, (n % 31) + 1));
}

/** Fixed-date holiday: Sunday moves to Monday, Saturday to Friday. */
function observed(day: string): string {
  const w = weekday(day);
  return w === 0 ? addDays(day, 1) : w === 6 ? addDays(day, -1) : day;
}

const cache = new Map<number, Set<string>>();
function holidays(year: number): Set<string> {
  let set = cache.get(year);
  if (!set) {
    const newYear = `${year}-01-01`;
    set = new Set([
      // The exchange does not close on Friday Dec 31 when New Year's Day is a Saturday.
      weekday(newYear) === 6 ? newYear : observed(newYear),
      nth(year, 1, 1, 3), // Martin Luther King Jr. Day
      nth(year, 2, 1, 3), // Washington's Birthday
      addDays(easter(year), -2), // Good Friday
      nth(year, 5, 1, -1), // Memorial Day
      observed(`${year}-06-19`), // Juneteenth
      observed(`${year}-07-04`),
      nth(year, 9, 1, 1), // Labor Day
      nth(year, 11, 4, 4), // Thanksgiving
      observed(`${year}-12-25`),
    ]);
    cache.set(year, set);
  }
  return set;
}

export function isMarketDay(day: string): boolean {
  const w = weekday(day);
  return w !== 0 && w !== 6 && !holidays(Number(day.slice(0, 4))).has(day);
}

/** The last n market days up to and including `today`, oldest first. */
export function lastMarketDays(today: string, n: number): string[] {
  const out: string[] = [];
  for (let d = today; out.length < n; d = addDays(d, -1)) if (isMarketDay(d)) out.unshift(d);
  return out;
}

/** Market days in a row up to today. Today only counts once done, and does not break it before. */
export function currentStreak(days: ReadonlySet<string>, today: string): number {
  let count = 0;
  for (let d = today; ; d = addDays(d, -1)) {
    if (!isMarketDay(d)) continue;
    if (days.has(d)) count++;
    else if (d !== today) return count;
  }
}

/** The longest run of market days in a row. */
export function longestStreak(days: ReadonlySet<string>): number {
  const sorted = [...days].filter(isMarketDay).sort();
  let best = 0;
  let run = 0;
  let next = "";
  for (const d of sorted) {
    run = d === next ? run + 1 : 1;
    best = Math.max(best, run);
    next = addDays(d, 1);
    while (!isMarketDay(next)) next = addDays(next, 1);
  }
  return best;
}

/** Days both people showed up. */
export const together = (a: ReadonlySet<string>, b: ReadonlySet<string>) => new Set([...a].filter((d) => b.has(d)));
