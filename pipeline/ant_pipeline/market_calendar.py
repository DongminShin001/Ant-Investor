"""When the US stock market is open, and when each day's data should be on the site.

Regular NYSE holidays are calculated. A one-off closure (such as a day of mourning) is not
known here: that day the job reports missing prices, which is a false alarm but never wrong data.
"""

from __future__ import annotations

from datetime import UTC, date, datetime, time, timedelta
from zoneinfo import ZoneInfo

NEW_YORK = ZoneInfo("America/New_York")
CLOSE = time(16, 0)
SETTLED = time(16, 45)
"""Before this, today's daily bar can still change."""
DUE = time(13, 0)
"""UTC. The last scheduled run for a trading day is the next morning, before this time."""


def _nth(year: int, month: int, weekday: int, n: int) -> date:
    first = date(year, month, 1)
    return first + timedelta(days=(weekday - first.weekday()) % 7 + 7 * (n - 1))


def _easter(y: int) -> date:
    a, b, c = y % 19, y // 100, y % 100
    d = (19 * a + b - b // 4 - (b - (b + 8) // 25 + 1) // 3 + 15) % 30
    e = (32 + 2 * (b % 4) + 2 * (c // 4) - d - c % 4) % 7
    f = d + e - 7 * ((a + 11 * d + 22 * e) // 451) + 114
    return date(y, f // 31, f % 31 + 1)


def holidays(year: int) -> set[date]:
    last_monday_of_may = date(year, 5, 31) - timedelta(days=date(year, 5, 31).weekday())
    days = {
        _nth(year, 1, 0, 3),  # Martin Luther King Jr. Day
        _nth(year, 2, 0, 3),  # Presidents' Day
        _easter(year) - timedelta(days=2),  # Good Friday
        last_monday_of_may,  # Memorial Day
        _nth(year, 9, 0, 1),  # Labor Day
        _nth(year, 11, 3, 4),  # Thanksgiving
    }
    for month, day in ((1, 1), (6, 19), (7, 4), (12, 25)):
        fixed = date(year, month, day)
        if fixed.weekday() == 6:
            days.add(fixed + timedelta(days=1))
        elif fixed.weekday() == 5:
            # New Year's Day on a Saturday is not made up for on the Friday before.
            if month != 1:
                days.add(fixed - timedelta(days=1))
        else:
            days.add(fixed)
    return days


def is_open(day: date) -> bool:
    return day.weekday() < 5 and day not in holidays(day.year)


def previous_open(day: date) -> date:
    day -= timedelta(days=1)
    while not is_open(day):
        day -= timedelta(days=1)
    return day


def next_open(day: date) -> date:
    day += timedelta(days=1)
    while not is_open(day):
        day += timedelta(days=1)
    return day


def last_finished_day(now: datetime) -> date:
    """The latest trading day whose closing prices are final."""
    local = now.astimezone(NEW_YORK)
    if is_open(local.date()) and local.time() >= SETTLED:
        return local.date()
    return previous_open(local.date())


def closing_time(day: date) -> datetime:
    return datetime.combine(day, CLOSE, NEW_YORK)


def due_after(day: date) -> datetime:
    """When the site is late if it still shows `day`: the morning after the next trading day."""
    return datetime.combine(next_open(day) + timedelta(days=1), DUE, UTC)
