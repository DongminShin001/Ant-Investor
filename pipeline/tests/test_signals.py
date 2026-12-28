"""The Python rules must judge a price exactly like the web app's sample rules do."""

import json
from datetime import date, timedelta
from pathlib import Path
from typing import Any

import pytest

from ant_pipeline.market_calendar import is_open
from ant_pipeline.signals import Context, big_picture, diagnose, market_pieces, move_scope
from ant_pipeline.sources import Bar

# Written by `npm run sample:export` in apps/web; CI fails when it is out of date.
PARITY: list[dict[str, Any]] = json.loads(
    (Path(__file__).parent / "fixtures/signal_parity.json").read_text()
)


def same(ours: Any, theirs: Any) -> bool:
    if isinstance(ours, dict):
        return ours.keys() == theirs.keys() and all(same(v, theirs[k]) for k, v in ours.items())
    if isinstance(ours, list):
        return len(ours) == len(theirs) and all(map(same, ours, theirs))
    return bool(ours == (pytest.approx(theirs) if isinstance(ours, float) else theirs))


@pytest.mark.parametrize("stock", PARITY, ids=lambda s: s["ticker"])
def test_same_answers_as_the_web_app(stock: dict[str, Any]) -> None:
    bars = [Bar(date.fromisoformat(b[0]), *b[1:]) for b in stock["bars"]]
    for day in stock["days"]:
        ctx = day["ctx"]
        context = Context(ctx["marketMovePct"], ctx["hasNews"], ctx["shortInterestPct"])
        assert same(big_picture(bars, day["i"]), day["weather"]), day["i"]
        assert same(
            diagnose(bars, context, day["i"]), {k: day[k] for k in ("kind", "scope", "checks")}
        ), day["i"]


def test_unknown_news_is_not_reported_as_no_news() -> None:
    bars = [Bar(date.fromisoformat(b[0]), *b[1:]) for b in PARITY[0]["bars"]]
    result = diagnose(bars, Context(0.1, None))
    assert {c["key"] for c in result["checks"]} == {"volume", "market", "trend", "rsi"}
    assert result["kind"] not in ("news", "shortCover", "profitTaking")


def make_bars(end: date, closes: list[float]) -> list[Bar]:
    """One bar per trading day, ending on `end`."""
    days: list[date] = []
    day = end
    while len(days) < len(closes):
        if is_open(day):
            days.append(day)
        day -= timedelta(days=1)
    return [
        Bar(d, c, c * 1.01, c * 0.99, c, 1000) for d, c in zip(reversed(days), closes, strict=True)
    ]


def test_market_pieces() -> None:
    closes = [100 + i * 0.1 for i in range(400)]
    closes[-1] = closes[-2] * 0.96  # a 4% fall on the last day
    bars = make_bars(date(2026, 12, 28), closes)
    p = market_pieces(bars)
    assert p["weekMoves"]["start"] == date(2026, 12, 28)
    assert len(p["weekMoves"]["days"]) == 1
    assert p["weekMoves"]["lastWeek"]["start"] == date(2026, 12, 21)  # Christmas week: 4 days
    assert [m["month"] for m in p["monthMoves"]] == ["2026-12", "2026-11", "2026-10", "2026-09"]
    by_day = {b.time: b.close for b in bars}
    november = (by_day[date(2026, 11, 30)] / by_day[date(2026, 10, 30)] - 1) * 100
    assert p["monthMoves"][1]["pct"] == pytest.approx(november)
    year = (closes[-1] / by_day[date(2025, 12, 31)] - 1) * 100
    assert p["yearMove"]["pct"] == pytest.approx(year)
    assert p["bigMove"]["active"] and p["bigMove"]["sp500Pct"] == pytest.approx(-4)
    assert p["bigMove"]["fromPeakPct"] == pytest.approx(-4)

    calm = market_pieces(make_bars(date(2026, 12, 29), [*closes, closes[-1]]))["bigMove"]
    assert not calm["active"] and calm["date"] == date(2026, 12, 28)


@pytest.mark.parametrize(
    ("pct", "market", "scope"),
    [
        (-2.1, -1.8, "market"),
        (0.7, 1.2, "market"),
        (-6.0, -1.5, "both"),
        (6.0, 0.2, "stock"),
        (-2.0, 1.0, "stock"),
        (0.4, -0.1, "small"),
        (0.0, 0.0, "small"),
    ],
)
def test_market_or_just_this_stock(pct: float, market: float, scope: str) -> None:
    assert move_scope(pct, market) == scope
