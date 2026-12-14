from datetime import UTC, datetime, timedelta

from ant_pipeline.change_detection import LastSummary, needs_refresh
from ant_pipeline.schemas import PriceSnapshot

NOW = datetime(2026, 1, 5, 15, 0, tzinfo=UTC)


def snap(price: float = 100.0, volume: int = 1_000, avg: int | None = 1_000) -> PriceSnapshot:
    return PriceSnapshot(
        ticker="AAPL",
        price=price,
        change_pct=0.0,
        volume=volume,
        avg_volume_20d=avg,
        captured_at=NOW,
    )


def last(price: float = 100.0, age: timedelta = timedelta(hours=1)) -> LastSummary:
    return LastSummary(ticker="AAPL", price_at_summary=price, created_at=NOW - age)


def test_first_time_always_refreshes() -> None:
    assert needs_refresh(snap(), None, False, NOW) == (True, "no_summary_yet")


def test_quiet_stock_reuses_summary() -> None:
    assert needs_refresh(snap(100.5), last(), False, NOW) == (False, "unchanged")


def test_price_move_triggers() -> None:
    assert needs_refresh(snap(103), last(), False, NOW) == (True, "price_move")


def test_volume_spike_triggers() -> None:
    assert needs_refresh(snap(volume=3_000), last(), False, NOW) == (True, "volume_spike")


def test_news_triggers() -> None:
    assert needs_refresh(snap(), last(), True, NOW) == (True, "new_news")


def test_stale_summary_triggers() -> None:
    assert needs_refresh(snap(), last(age=timedelta(hours=25)), False, NOW) == (True, "stale")
