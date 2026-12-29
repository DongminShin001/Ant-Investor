"""Rules that describe a price (long-term weather, move type, what the market did) and a company.

`big_picture`, `diagnose` and `health` are the same rules as apps/web/src/lib/analysis.ts, which the
sample data uses. tests/test_signals.py checks both give the same answers. They describe what
happened and are never buy or sell signals.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any

from .content_models import CompanyReport
from .sources import Bar

BIG_FALL_PCT = -3.0
"""A one-day fall of the whole market this large puts the big-move banner on the home page."""
KEEP_MOVE_PCT = 3.0
"""Moves at least this large stay marked on a stock's chart."""


def change_pct(bars: Sequence[Bar], i: int = -1) -> float:
    i %= len(bars)
    return (bars[i].close / bars[i - 1].close - 1) * 100


def _sma(bars: Sequence[Bar], end: int, n: int) -> float | None:
    if end + 1 < n:
        return None
    return sum(b.close for b in bars[end - n + 1 : end + 1]) / n


def _rsi(bars: Sequence[Bar], end: int, n: int = 14) -> float | None:
    if end < n:
        return None
    moves = [bars[i].close - bars[i - 1].close for i in range(end - n + 1, end + 1)]
    gain = sum(m for m in moves if m >= 0)
    loss = -sum(m for m in moves if m < 0)
    return 100.0 if loss == 0 else 100 - 100 / (1 + gain / loss)


def big_picture(bars: Sequence[Bar], end: int = -1) -> dict[str, Any]:
    """The value of `stockWeather`."""
    end %= len(bars)
    close = bars[end].close
    ma200 = _sma(bars, end, 200) or close
    ma50 = _sma(bars, end, 50) or close
    above = close >= ma200
    trend = "up" if above and ma50 > ma200 else "down" if not above and ma50 < ma200 else "side"

    days = 0
    for i in range(end, 198, -1):
        average = _sma(bars, i, 200)
        if average is None or (bars[i].close >= average) != above:
            break
        days += 1

    year = bars[max(0, end - 251) : end + 1]
    low = min(b.low for b in year)
    high = max(b.high for b in year)
    return {
        "trend": trend,
        "vsMa200Pct": (close / ma200 - 1) * 100,
        "monthsOnSide": days // 21,
        "aboveMa200": above,
        "low52": low,
        "high52": high,
        "pos52": (close - low) / (high - low) if high > low else 0.5,
        "change1yPct": (close / year[0].close - 1) * 100,
    }


@dataclass(frozen=True)
class Context:
    market_pct: float
    has_news: bool | None
    """None = the news could not be checked, which is not the same as no news."""
    short_pct: float | None = None
    """Share of stock sold short. None = we have no source for it yet."""


def volume_ratio(bars: Sequence[Bar], i: int = -1) -> float:
    i %= len(bars)
    before = bars[max(0, i - 20) : i]
    return bars[i].volume / (sum(b.volume for b in before) / len(before))


def move_scope(pct: float, market: float) -> str:
    """Was it the whole market, or this stock? Asked before any reason is given."""
    same_way = (market > 0) - (market < 0) == (pct > 0) - (pct < 0)
    beyond = abs(pct - market)
    if same_way and abs(market) >= 1 and beyond < abs(market):
        return "market"
    if abs(pct) < 1 and beyond < 1:
        return "small"
    if same_way and abs(market) >= 0.5:
        return "market" if beyond < abs(market) else "both"
    return "stock"


def diagnose(bars: Sequence[Bar], ctx: Context, i: int = -1) -> dict[str, Any]:
    """What kind of move it was, and the checks behind that. Unknown checks are left out."""
    i %= len(bars)
    pct = change_pct(bars, i)
    volume = volume_ratio(bars, i)
    before = _rsi(bars, i - 1)
    rsi = 50.0 if before is None else before
    big = big_picture(bars, i - 1)
    up = pct > 0
    market = ctx.market_pct
    same_way = (market > 0) - (market < 0) == (pct > 0) - (pct < 0)
    news = ctx.has_news is True
    no_news = ctx.has_news is False
    uptrend = big["trend"] == "up"

    if abs(market) >= 1 and same_way and abs(pct) < 2 * abs(market):
        kind = "market"
    elif up and (ctx.short_pct or 0) >= 10 and volume >= 2 and no_news:
        kind = "shortCover"
    elif up and rsi < 30 and not news:
        kind = "oversoldBounce"
    elif not up and rsi > 70 and no_news:
        kind = "profitTaking"
    elif news and volume >= 0.8:
        kind = "news"
    elif up and volume >= 1.5 and uptrend:
        kind = "trendUp"
    elif volume < 0.8:
        kind = "lowVolume"
    elif not up and no_news and uptrend and volume >= 1.5:
        kind = "profitTaking"
    else:
        kind = "normal"

    def check(key: str, value: float | bool, status: str) -> dict[str, Any]:
        return {"key": key, "value": value, "status": status}

    checks = [
        check(
            "volume", volume, "strong" if volume >= 1.5 else "weak" if volume < 0.8 else "neutral"
        ),
        check("news", news, "strong" if news else "neutral") if ctx.has_news is not None else None,
        check("market", market, "warn" if abs(market) >= 1 else "neutral"),
        check("trend", big["aboveMa200"], "strong" if big["aboveMa200"] else "weak"),
        check("rsi", rsi, "warn" if rsi > 70 or rsi < 30 else "neutral"),
        check("short", ctx.short_pct, "warn" if ctx.short_pct >= 10 else "neutral")
        if ctx.short_pct is not None
        else None,
    ]
    return {"kind": kind, "scope": move_scope(pct, market), "checks": [c for c in checks if c]}


# ---------------------------------------------------------------- the company itself


def health(r: CompanyReport) -> dict[str, Any]:
    """Growth, margin and debt of `stockHealth`: the same limits for every company."""

    def grade(value: float, good: float, ok: float) -> dict[str, Any]:
        return {
            "value": value,
            "status": "good" if value >= good else "ok" if value >= ok else "weak",
        }

    debt = r.owed / r.equity
    return {
        "growth": grade((r.revenue / r.revenue_before - 1) * 100, 10, 0),
        "margin": grade(r.operating_income / r.revenue * 100, 15, 5),
        "debt": {**grade(-debt, -0.5, -1.5), "value": debt},
    }


# ---------------------------------------------------------------- the whole market


def _move(bars: Sequence[Bar], before: int, end: int) -> dict[str, Any]:
    pct = (bars[end].close / bars[before].close - 1) * 100
    return {"pct": pct, "trend": big_picture(bars, end)["trend"]}


def _monday(day: date) -> date:
    return day - timedelta(days=day.weekday())


def market_pieces(bars: Sequence[Bar]) -> dict[str, Any]:
    """Every piece that is calculated from the market's daily prices."""
    last = len(bars) - 1
    today = bars[last].time
    big = big_picture(bars)

    week = _monday(today)
    week_start = next(i for i, b in enumerate(bars) if b.time >= week)
    before = _monday(bars[week_start - 1].time)
    before_start = next(i for i, b in enumerate(bars) if b.time >= before)

    ends = [i for i in range(last) if bars[i].time.month != bars[i + 1].time.month] + [last]
    months = [
        {"month": f"{bars[e].time:%Y-%m}", **_move(bars, b, e)}
        for b, e in zip(ends[-5:-1], ends[-4:], strict=True)
    ]
    new_year = max(i for i in range(last) if bars[i].time.year < today.year)

    # Enough history before it to know the weather that day.
    falls = {i: change_pct(bars, i) for i in range(201, last + 1)}
    fall = max((i for i, p in falls.items() if p <= BIG_FALL_PCT), default=None)
    if fall is None:
        fall = min(falls, key=lambda i: falls[i])
    peak = max(b.close for b in bars[: fall + 1])

    return {
        "marketHistory": {"days": [b.time for b in bars], "closes": [b.close for b in bars]},
        "marketWeather": {
            "date": today,
            **{k: big[k] for k in ("trend", "aboveMa200", "monthsOnSide")},
        },
        "weekMoves": {
            "start": week,
            "days": [
                {"date": bars[i].time, "pct": change_pct(bars, i)}
                for i in range(week_start, last + 1)
            ],
            "lastWeek": {"start": before, **_move(bars, before_start - 1, week_start - 1)},
        },
        "monthMoves": months[::-1],
        "yearMove": {"year": today.year, **_move(bars, new_year, last)},
        "bigMove": {
            "active": fall == last and falls[fall] <= BIG_FALL_PCT,
            "date": bars[fall].time,
            "sp500Pct": falls[fall],
            "fromPeakPct": (bars[fall].close / peak - 1) * 100,
            "from": big_picture(bars, fall - 1)["trend"],
            "to": big_picture(bars, fall)["trend"],
        },
    }
