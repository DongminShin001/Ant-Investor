"""When the big US economic reports come out, and how the last ones turned out.

The dates are copied from the agencies' own schedules, which are published a year ahead. Add the
next year each autumn: the update log warns when a list runs low. Checked 2026-12-28 against
the government-wide list (whitehouse.gov, FY2027-PFEI.pdf) and:

- cpi, jobs: https://www.bls.gov/schedule/news_release/
- fed: https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm (last day of each meeting)
- gdp, spending: https://apps.bea.gov/API/signup/release_dates.json
- retail: https://www.census.gov/retail/release_schedule.html
"""

from __future__ import annotations

import logging
from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta
from typing import Any

from .content_models import CalendarKey, NumberKey
from .market_calendar import NEW_YORK
from .sources import RateRange

log = logging.getLogger(__name__)
RUNS_LOW = timedelta(days=60)


def _days(first: str, *by_year: tuple[int, str]) -> tuple[date, ...]:
    """Days written as "month/day", after the last one of the year before."""
    found = [date.fromisoformat(first)]
    for year, days in by_year:
        for text in days.split():
            month, day = text.split("/")
            found.append(date(year, int(month), int(day)))
    return tuple(found)


_BEA = _days(
    "2026-12-23",
    (2027, "1/28 2/25 3/31 4/29 5/27 6/25 7/29 8/25 9/30 10/28 11/24 12/22"),
)
MORNING = time(8, 30)


@dataclass(frozen=True)
class Report:
    days: tuple[date, ...]
    impact: str
    numbers: tuple[NumberKey, ...] = ()
    """The numbers on our site that this report updates."""
    at: time = MORNING
    """New York time."""

    def times(self) -> list[datetime]:
        return [datetime.combine(d, self.at, NEW_YORK) for d in self.days]


REPORTS: dict[CalendarKey, Report] = {
    "cpi": Report(
        _days(
            "2026-12-10",
            (2027, "1/13 2/11 3/10 4/13 5/12 6/10 7/14 8/11 9/14 10/14 11/10 12/10"),
        ),
        "high",
        ("cpi", "coreCpi"),
    ),
    "jobs": Report(
        _days("2026-12-04", (2027, "1/8 2/5 3/5 4/2 5/7 6/4 7/2 8/6 9/3 10/8 11/5 12/3")),
        "high",
        ("jobs", "payrolls"),
    ),
    "fed": Report(
        _days("2026-12-09", (2027, "1/27 3/17 4/28 6/9 7/28 9/15 10/27 11/17")),
        "high",
        ("fed",),
        time(14, 0),
    ),
    "retail": Report(
        _days(
            "2026-12-16",
            (2027, "1/15 2/17 3/16 4/16 5/14 6/16 7/16 8/16 9/16 10/15 11/16 12/15"),
        ),
        "medium",
    ),
    "gdp": Report(_BEA, "medium"),
    "spending": Report(_BEA, "medium"),
}


@dataclass
class Latest:
    """What the agencies have published so far."""

    values: dict[str, tuple[str, str]] = field(default_factory=dict)
    """Value and the one a month before, as shown on the site."""
    months: dict[str, date] = field(default_factory=dict)
    """First day of the month each value is about."""
    rates: Sequence[RateRange] = ()


def next_time(key: CalendarKey, now: datetime) -> datetime | None:
    return next((t for t in REPORTS[key].times() if t > now), None)


def show_range(r: RateRange) -> str:
    return f"{r.low:.2f}–{r.high:.2f}%"


def _month_before(day: date) -> date:
    return (day.replace(day=1) - timedelta(days=1)).replace(day=1)


def _results(key: CalendarKey, released: date, latest: Latest) -> list[dict[str, str]]:
    """The numbers of that very release. Empty while the agency has not published them yet."""
    if key == "fed":
        before = [r for r in latest.rates if r.day <= released]
        after = [r for r in latest.rates if r.day > released]  # it starts the next day
        if not before or not after:
            return []
        return [{"number": "fed", "value": show_range(after[0]), "before": show_range(before[-1])}]
    return [
        {"number": n, "value": latest.values[n][0], "before": latest.values[n][1]}
        for n in REPORTS[key].numbers
        if latest.months.get(n) == _month_before(released)
    ]


def build_calendar(
    now: datetime, latest: Latest, old: Sequence[Mapping[str, Any]]
) -> tuple[list[dict[str, Any]], bool]:
    """One entry per report, the soonest first, and whether every report has a next date."""
    kept = {e["key"]: e["last"] for e in old}
    events: list[dict[str, Any]] = []
    for key, report in REPORTS.items():
        coming = next_time(key, now)
        if report.days[-1] - now.date() < RUNS_LOW:
            log.warning("Add next year's dates for %r to release_calendar.py", key)
        if coming is None:
            continue
        last = max((t for t in report.times() if t <= now), default=None)
        entry: dict[str, Any] | None = None
        if last:
            day = last.astimezone(NEW_YORK).date()
            entry = {"date": last, "results": _results(key, day, latest)}
            # A source that is down for a day must not take back a result we already had.
            before = kept.get(key)
            same = before and datetime.fromisoformat(before["date"]) == last
            if before and same and len(before["results"]) > len(entry["results"]):
                entry = dict(before)
        events.append({"key": key, "impact": report.impact, "next": coming, "last": entry})
    events.sort(key=lambda e: e["next"])
    return events, len(events) == len(REPORTS)
