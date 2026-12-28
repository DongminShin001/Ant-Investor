from datetime import UTC, date, datetime

import pytest

from ant_pipeline.market_calendar import due_after, holidays, last_finished_day


def test_holidays_match_the_exchange() -> None:
    assert sorted(holidays(2026)) == [
        date(2026, 1, 1),
        date(2026, 1, 19),
        date(2026, 2, 16),
        date(2026, 4, 3),
        date(2026, 5, 25),
        date(2026, 6, 19),
        date(2026, 7, 3),
        date(2026, 9, 7),
        date(2026, 11, 26),
        date(2026, 12, 25),
    ]
    # Saturday, 1 January 2028: the exchange stays open on the Friday before.
    assert date(2027, 12, 31) not in holidays(2027)
    assert not {d for d in holidays(2028) if d.month == 1 and d.day < 10}


@pytest.mark.parametrize(
    ("now", "day"),
    [
        ("2026-12-28T21:30", date(2026, 12, 24)),  # Monday 4:30 pm: not settled; Friday was closed
        ("2026-12-28T22:17", date(2026, 12, 28)),
        ("2026-12-29T01:17", date(2026, 12, 28)),
        ("2026-07-07T20:50", date(2026, 7, 7)),  # summer time
        ("2026-12-27T12:00", date(2026, 12, 24)),
    ],
)
def test_last_finished_day(now: str, day: date) -> None:
    assert last_finished_day(datetime.fromisoformat(now).replace(tzinfo=UTC)) == day


def test_due_skips_weekends_and_holidays() -> None:
    assert due_after(date(2026, 12, 28)) == datetime(2026, 12, 30, 13, tzinfo=UTC)
    assert due_after(date(2026, 12, 24)) == datetime(2026, 12, 29, 13, tzinfo=UTC)
