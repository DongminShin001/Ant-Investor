"""The Ant Mood Meter: how calm the markets are, 0 (very nervous) to 100 (very calm).

It is the share of days in the past five years that were more nervous than this one, by the
Financial Stress Index of the Office of Financial Research (US Treasury). That index is free to
show and needs no price licence. It covers markets worldwide and is about two working days late.
"""

from __future__ import annotations

from collections.abc import Sequence
from datetime import date, timedelta
from typing import Any

from .sources import SourceError, StressDay

WINDOW = timedelta(days=5 * 365)
MIN_DAYS = 1000
TOO_OLD = timedelta(days=10)


def _score(value: float, days: Sequence[StressDay]) -> int:
    worse = sum(d.total > value for d in days) + sum(d.total == value for d in days) / 2
    return round(100 * worse / len(days))


def mood(days: Sequence[StressDay], today: date) -> dict[str, Any]:
    last = days[-1]
    if today - last.day > TOO_OLD:
        raise SourceError(f"OFR: the newest stress index is from {last.day}")
    window = [d for d in days if d.day > last.day - WINDOW]
    if len(window) < MIN_DAYS:
        raise SourceError(f"OFR: only {len(window)} days to compare with")
    if abs(sum(last.parts.values()) - last.total) > 0.05:
        raise SourceError("OFR: the parts do not add up to the stress index")
    week_ago = next(d for d in reversed(window) if d.day <= last.day - timedelta(days=7))
    return {
        "date": last.day,
        "score": _score(last.total, window),
        "weekAgo": _score(week_ago.total, window),
        "stress": round(last.total, 2),
        "parts": [{"key": k, "value": round(v, 2)} for k, v in last.parts.items()],
    }
