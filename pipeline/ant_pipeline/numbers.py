"""The "big numbers to know" and the short rule-made notes next to them."""

from __future__ import annotations

import logging
from datetime import date, datetime, time, timedelta
from typing import Any

from .fact_check import Lang
from .market_calendar import NEW_YORK
from .sources import Economy, SourceError

log = logging.getLogger(__name__)
CPI_RELEASE = 10
JOBS_RELEASE = 50
RELEASE_TIME = time(8, 30)
"""New York time, for both the inflation and the jobs report."""
ORDER = ("cpi", "coreCpi", "fed", "t10", "jobs", "payrolls", "usdkrw")
INFLATION_GOAL = 2.0

Series = list[tuple[date, float]]
Notes = dict[Lang, dict[str, str]]


def _number(
    key: str, category: str, value: str, previous: str, next_: Any = None
) -> dict[str, Any]:
    return {"key": key, "category": category, "value": value, "previous": previous, "next": next_}


def _fed(low: Series, high: Series) -> tuple[str, str, date | None]:
    """Range now, range before the last change, and the day it changed."""
    lows = dict(low)
    steps: list[tuple[date, str]] = []
    for day, top in high:
        if day not in lows:
            continue
        text = f"{lows[day]:.2f}–{top:.2f}%"
        if not steps or steps[-1][1] != text:
            steps.append((day, text))
    if not steps:
        raise SourceError("FRED: the two ends of the Fed's rate do not line up")
    if len(steps) == 1:
        return steps[0][1], steps[0][1], None
    return steps[-1][1], steps[-2][1], steps[-1][0]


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


def fetch_numbers(
    economy: Economy, now: datetime
) -> tuple[dict[str, dict[str, Any]], Notes, list[str]]:
    """Numbers by key, notes per language, and the keys that could not be fetched."""
    today = now.astimezone(NEW_YORK).date()
    start = today - timedelta(days=800)
    numbers: dict[str, dict[str, Any]] = {}
    notes: Notes = {"en": {}, "ko": {}}

    def note(key: str, texts: dict[Lang, str]) -> None:
        for lang, text in texts.items():
            notes[lang][key] = text

    def next_time(release: int) -> datetime | None:
        try:
            day = economy.next_release(release, today)
        except SourceError as e:
            log.warning("No next release date: %s", e)
            return None
        return datetime.combine(day, RELEASE_TIME, NEW_YORK) if day else None

    # The 12-month change the news quotes is the one without seasonal adjustment.
    def cpi() -> None:
        s = economy.series("CPIAUCNS", start, "pc1")
        numbers["cpi"] = _number(
            "cpi", "prices", f"{s[-1][1]:.1f}%", f"{s[-2][1]:.1f}%", next_time(CPI_RELEASE)
        )
        note("cpi", _cpi_note(s[-1][1]))

    def core() -> None:
        s = economy.series("CPILFENS", start, "pc1")
        numbers["coreCpi"] = _number(
            "coreCpi", "prices", f"{s[-1][1]:.1f}%", f"{s[-2][1]:.1f}%", next_time(CPI_RELEASE)
        )

    def fed() -> None:
        value, before, changed = _fed(
            economy.series("DFEDTARL", start), economy.series("DFEDTARU", start)
        )
        numbers["fed"] = _number("fed", "rates", value, before)
        note("fed", _fed_note(changed))

    def t10() -> None:
        s = economy.series("DGS10", start)
        numbers["t10"] = _number("t10", "rates", f"{s[-1][1]:.2f}%", f"{s[-2][1]:.2f}%")

    def jobs() -> None:
        s = economy.series("UNRATE", start)
        numbers["jobs"] = _number(
            "jobs", "jobs", f"{s[-1][1]:.1f}%", f"{s[-2][1]:.1f}%", next_time(JOBS_RELEASE)
        )
        note("jobs", _jobs_note(s[-1][1], s[-2][1]))

    def payrolls() -> None:
        s = economy.series("PAYEMS", start, "chg")  # thousands of people
        numbers["payrolls"] = _number(
            "payrolls", "jobs", f"{s[-1][1]:+,.0f}K", f"{s[-2][1]:+,.0f}K", next_time(JOBS_RELEASE)
        )

    def usdkrw() -> None:
        # The Fed publishes a week of daily rates every Monday, so the note says which day it is.
        s = economy.series("DEXKOUS", start)
        numbers["usdkrw"] = _number("usdkrw", "market", f"{s[-1][1]:,.0f}", f"{s[-2][1]:,.0f}")
        day = s[-1][0]
        note(
            "usdkrw",
            {
                "en": f"What one dollar cost in won on {day:%B} {day.day}",
                "ko": f"{day.month}월 {day.day}일에 1달러를 사는 데 든 원화",
            },
        )

    failed: list[str] = []
    for key, fetch in zip(ORDER, (cpi, core, fed, t10, jobs, payrolls, usdkrw), strict=True):
        try:
            fetch()
        except SourceError as e:
            log.error("Number %s: %s", key, e)
            failed.append(key)
    return numbers, notes, failed
