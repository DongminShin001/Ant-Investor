"""The "big numbers to know" and the short rule-made notes next to them."""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from typing import Any

from .content_models import CalendarKey
from .fact_check import Lang
from .market_calendar import NEW_YORK
from .release_calendar import Latest, next_time, show_range
from .sources import Economy, RateRange, Series, SourceError

log = logging.getLogger(__name__)
CPI = "CUUR0000SA0"
CORE_CPI = "CUUR0000SA0L1E"
UNEMPLOYMENT = "LNS14000000"
PAYROLLS = "CES0000000001"
"""Series names at the Bureau of Labor Statistics. Prices are the ones without seasonal
adjustment, because the yearly change the news quotes comes from those."""
UNKNOWN = "–"
"""Shown when a month was never published, such as October 2025 (government shutdown)."""
TOO_OLD = timedelta(days=10)
ORDER = ("cpi", "coreCpi", "fed", "t10", "jobs", "payrolls", "usdkrw")
INFLATION_GOAL = 2.0

Notes = dict[Lang, dict[str, str]]


def _fed(days: list[RateRange]) -> tuple[str, str, date | None]:
    """Range now, range before the last change, and the day it changed."""
    steps: list[tuple[date, str]] = []
    for d in days:
        text = show_range(d)
        if not steps or steps[-1][1] != text:
            steps.append((d.day, text))
    if len(steps) == 1:
        return steps[0][1], steps[0][1], None
    return steps[-1][1], steps[-2][1], steps[-1][0]


def _months_back(day: date, months: int) -> date:
    years, month = divmod(day.year * 12 + day.month - 1 - months, 12)
    return date(years, month + 1, 1)


def yearly_change(levels: Series, month: date) -> float | None:
    """How much higher than twelve months earlier, in percent, as the agency rounds it."""
    by_month = dict(levels)
    now, before = by_month.get(month), by_month.get(_months_back(month, 12))
    return round((now / before - 1) * 100, 1) if now and before else None


def _cpi_note(now: float) -> dict[Lang, str]:
    # Compared as shown on the site, so the words never disagree with the number.
    gap = round(now, 1) - INFLATION_GOAL
    if abs(gap) < 0.25:
        return {
            "en": "Prices are rising at about the 2% a year the Fed wants",
            "ko": "연준 목표인 연 2%에 가깝게 오르는 중",
        }
    if gap > 0:
        return {
            "en": "Prices are rising faster than the 2% a year the Fed wants",
            "ko": "연준 목표인 연 2%보다 빠르게 오르는 중",
        }
    return {
        "en": "Prices are rising slower than the 2% a year the Fed wants",
        "ko": "연준 목표인 연 2%보다 느리게 오르는 중",
    }


def _jobs_note(now: float, before: float) -> dict[Lang, str]:
    now, before = round(now, 1), round(before, 1)
    if now == before:
        return {"en": "Same as the month before", "ko": "지난달과 같음"}
    if now > before:
        return {
            "en": "More people are looking for work than the month before",
            "ko": "지난달보다 일자리를 찾는 사람 비율이 늘었음",
        }
    return {
        "en": "Fewer people are looking for work than the month before",
        "ko": "지난달보다 일자리를 찾는 사람 비율이 줄었음",
    }


def _fed_note(changed: date | None) -> dict[Lang, str]:
    if changed is None:
        return {"en": "Unchanged for over two years", "ko": "2년 넘게 그대로"}
    return {
        "en": f"In place since {changed:%B %Y}",
        "ko": f"{changed.year}년 {changed.month}월부터 이 수준",
    }


@dataclass
class Fetched:
    numbers: dict[str, dict[str, Any]] = field(default_factory=dict)
    notes: Notes = field(default_factory=lambda: {"en": {}, "ko": {}})
    latest: Latest = field(default_factory=Latest)
    failed: list[str] = field(default_factory=list)
    """The numbers that could not be fetched."""


def fetch_numbers(economy: Economy, now: datetime) -> Fetched:
    today = now.astimezone(NEW_YORK).date()
    out = Fetched()

    def note(key: str, texts: dict[Lang, str]) -> None:
        for lang, text in texts.items():
            out.notes[lang][key] = text

    def add(key: str, category: str, value: str, previous: str, event: CalendarKey | None) -> None:
        number: dict[str, Any] = {"key": key, "category": category}
        number |= {"value": value, "previous": previous, "next": None}
        if event:
            number |= {"next": next_time(event, now), "event": event}
        out.numbers[key] = number

    def monthly(
        key: str, category: str, event: CalendarKey, month: date, value: str, previous: str | None
    ) -> None:
        add(key, category, value, previous or UNKNOWN, event)
        out.latest.values[key] = (value, previous or UNKNOWN)
        out.latest.months[key] = month

    try:
        ids = (CPI, CORE_CPI, UNEMPLOYMENT, PAYROLLS)
        bls: dict[str, Series] = economy.monthly(ids, today.year - 2, today.year)
    except SourceError as e:
        log.error("%s", e)
        bls = {}

    def levels(series_id: str) -> Series:
        if series_id not in bls:
            raise SourceError("nothing from BLS")
        return bls[series_id]

    def inflation(key: str, series_id: str) -> float:
        series = levels(series_id)
        month = series[-1][0]
        change = yearly_change(series, month)
        if change is None:
            raise SourceError(f"BLS: no value a year before {month}")
        before = yearly_change(series, _months_back(month, 1))
        monthly(
            key,
            "prices",
            "cpi",
            month,
            f"{change:.1f}%",
            None if before is None else f"{before:.1f}%",
        )
        return change

    def cpi() -> None:
        note("cpi", _cpi_note(inflation("cpi", CPI)))

    def core() -> None:
        inflation("coreCpi", CORE_CPI)

    def fed() -> None:
        days = economy.fed_range(today - timedelta(days=800), today)
        _fresh(days[-1].day, today)
        out.latest.rates = days
        value, before, changed = _fed(days)
        add("fed", "rates", value, before, "fed")
        note("fed", _fed_note(changed))

    def t10() -> None:
        s = economy.ten_year(today)
        _fresh(s[-1][0], today)
        add("t10", "rates", f"{s[-1][1]:.2f}%", f"{s[-2][1]:.2f}%", None)

    def jobs() -> None:
        s = levels(UNEMPLOYMENT)
        month, rate = s[-1]
        before = dict(s).get(_months_back(month, 1))
        text = None if before is None else f"{before:.1f}%"
        monthly("jobs", "jobs", "jobs", month, f"{rate:.1f}%", text)
        if before is not None:
            note("jobs", _jobs_note(rate, before))

    def payrolls() -> None:
        people = dict(levels(PAYROLLS))  # thousands
        month = max(people)

        def added(m: date) -> str | None:
            before = people.get(_months_back(m, 1))
            return f"{people[m] - before:+,.0f}K" if m in people and before else None

        value = added(month)
        if value is None:
            raise SourceError(f"BLS: no value a month before {month}")
        monthly("payrolls", "jobs", "jobs", month, value, added(_months_back(month, 1)))

    def usdkrw() -> None:
        # The Fed publishes a week of daily rates every Monday, so the note says which day it is.
        s = economy.won_per_dollar()
        day = s[-1][0]
        if today - day > 2 * TOO_OLD:
            raise SourceError(f"Fed H.10: the newest rate is from {day}")
        add("usdkrw", "market", f"{s[-1][1]:,.0f}", f"{s[-2][1]:,.0f}", None)
        note(
            "usdkrw",
            {
                "en": f"What one dollar cost in won on {day:%B} {day.day}",
                "ko": f"{day.month}월 {day.day}일에 1달러를 사는 데 든 원화",
            },
        )

    for key, fetch in zip(ORDER, (cpi, core, fed, t10, jobs, payrolls, usdkrw), strict=True):
        try:
            fetch()
        except SourceError as e:
            log.error("Number %s: %s", key, e)
            out.failed.append(key)
    return out


def _fresh(day: date, today: date) -> None:
    if today - day > TOO_OLD:
        raise SourceError(f"the newest value is from {day}")
