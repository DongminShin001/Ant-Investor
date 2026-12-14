"""Decide which tickers actually need a fresh AI summary.

This is the main cost saver: quiet stocks reuse their last summary, so the AI
is only called for stocks that moved, had a volume spike, or got new news.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta

from .schemas import PriceSnapshot


@dataclass(frozen=True)
class Thresholds:
    price_move_pct: float = 2.0
    """Re-analyze if |change since last summary| is at least this many percent."""
    volume_ratio: float = 2.0
    """Re-analyze if volume is at least this multiple of the 20-day average."""
    max_age: timedelta = timedelta(hours=24)
    """Re-analyze anyway if the last summary is older than this."""


@dataclass(frozen=True)
class LastSummary:
    ticker: str
    price_at_summary: float
    created_at: datetime


def needs_refresh(
    snap: PriceSnapshot,
    last: LastSummary | None,
    has_new_news: bool,
    now: datetime,
    t: Thresholds = Thresholds(),
) -> tuple[bool, str]:
    """Return (should_refresh, reason)."""
    if last is None:
        return True, "no_summary_yet"
    if has_new_news:
        return True, "new_news"
    if now - last.created_at >= t.max_age:
        return True, "stale"
    move = abs(snap.price - last.price_at_summary) / last.price_at_summary * 100
    if move >= t.price_move_pct:
        return True, "price_move"
    if snap.avg_volume_20d and snap.volume >= t.volume_ratio * snap.avg_volume_20d:
        return True, "volume_spike"
    return False, "unchanged"
