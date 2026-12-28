from datetime import UTC, date, datetime, timedelta
from typing import Any

from ant_pipeline.accuracy import (
    REPORT_COUNTS,
    REVIEWS,
    ReportCount,
    Review,
    last_week,
    pick,
    run_pick,
    run_publish,
    weekly_report,
)
from ant_pipeline.content_models import StockWhy
from ant_pipeline.store import MemoryStore

WEEK = date(2026, 12, 14)


def why(day: date, text: str = "It rose.") -> StockWhy:
    return StockWhy(
        time=day, easy=text, advanced=text, headline=None, headline_source=None, basis="none"
    )


def days(n: int, start: date = WEEK) -> list[StockWhy]:
    return [why(start + timedelta(days=i)) for i in range(n)]


def test_last_week_is_the_finished_one_in_new_york() -> None:
    assert last_week(datetime(2026, 12, 28, 21, tzinfo=UTC)) == date(2026, 12, 21)
    # Still Sunday evening in New York.
    assert last_week(datetime(2026, 12, 28, 3, tzinfo=UTC)) == date(2026, 12, 14)


def test_sample_is_random_repeatable_and_from_that_week_only() -> None:
    whys = {t: [*days(5), *days(5, WEEK - timedelta(days=7))] for t in "ABCDEFGH"}
    first, again = pick(WEEK, whys, whys, []), pick(WEEK, whys, whys, [])
    assert first == again
    assert len({(r.ticker, r.day) for r in first}) == 20
    assert all(WEEK <= r.day < WEEK + timedelta(days=7) for r in first)


def test_reported_explanations_are_added_but_not_as_random_picks() -> None:
    whys = {"A": [*days(1), why(WEEK - timedelta(days=5)), why(WEEK + timedelta(days=8))]}
    reports = [ReportCount(ticker="A", day=w.time, reports=3) for w in whys["A"]]
    reports.append(ReportCount(ticker="ZZZ", day=WEEK, reports=1))
    assert [(r.day, r.week, r.picked_by) for r in pick(WEEK, whys, whys, reports)] == [
        (WEEK, WEEK, "random"),
        (WEEK - timedelta(days=5), WEEK - timedelta(days=7), "report"),
    ]


def review(ticker: str, **changes: Any) -> Review:
    base = {"week": WEEK, "ticker": ticker, "day": WEEK, "picked_by": "random"}
    said = {"said_en": "It rose.", "said_ko": "올랐어요."}
    return Review.model_validate({**base, **said, **changes})


def test_a_week_waits_until_everything_is_checked_and_corrected() -> None:
    right, wrong = review("A", verdict="right"), review("B", verdict="wrong")
    assert weekly_report([right, review("B")], []) == ([], [WEEK])
    assert weekly_report([right, wrong], []) == ([], [WEEK])
    fixed = wrong.model_copy(update={"fixed_en": "x", "fixed_ko": "y"})
    reported = review("C", picked_by="report", verdict="wrong")
    counts = [ReportCount(ticker="C", day=WEEK + timedelta(days=2), reports=4)]
    (week,), waiting = weekly_report([right, fixed, reported], counts)
    assert waiting == []
    # The reported one is not in the score.
    assert (week.right, week.wrong, week.reports) == (1, 1, 4)


class FakeTables(MemoryStore):
    """MemoryStore plus the two private tables."""

    def __init__(self) -> None:
        super().__init__()
        self.tables: dict[str, list[dict[str, Any]]] = {REVIEWS: [], REPORT_COUNTS: []}

    def table_rows(self, table: str, params: dict[str, str]) -> list[dict[str, Any]]:
        assert "order" in params
        want = {k: v[3:] for k, v in params.items() if v.startswith("eq.")}
        return [r for r in self.tables[table] if all(r[k] == v for k, v in want.items())]

    def add_new(self, table: str, rows: list[dict[str, Any]], unique: str) -> None:
        self.tables[table] += rows


def test_pick_check_and_publish() -> None:
    db = FakeTables()
    db.rows["tickers", "", "all"] = [{"ticker": "TSLA"}]
    news = {"headline": "Deliveries beat", "headlineSource": {"name": "N", "url": "https://n.com"}}
    for lang, text in (("en", "It rose on deliveries."), ("ko", "인도량 덕분에 올랐어요.")):
        old = [
            {"time": d.isoformat(), "easy": text, "advanced": text, **news, "basis": "news"}
            for d in (WEEK + timedelta(days=1), WEEK)
        ]
        db.rows["stockWhy", "TSLA", lang] = old
    assert run_pick(db, WEEK) == 2
    # A week is sampled once, however often the job runs.
    db.rows["stockWhy", "TSLA", "en"].append(
        {**db.rows["stockWhy", "TSLA", "en"][0], "time": (WEEK + timedelta(days=2)).isoformat()}
    )
    db.rows["stockWhy", "TSLA", "ko"].append(
        {**db.rows["stockWhy", "TSLA", "ko"][0], "time": (WEEK + timedelta(days=2)).isoformat()}
    )
    assert run_pick(db, WEEK) == 0
    for lang in ("en", "ko"):
        db.rows["stockWhy", "TSLA", lang].pop()
    # The database fills in what the pick leaves out.
    assert "verdict" not in db.tables[REVIEWS][0]
    assert run_publish(db) == [WEEK]
    assert db.rows["accuracyWeeks", "", "all"] == []

    checked = "2026-12-22T15:00:00+00:00"
    for r in db.tables[REVIEWS]:
        r |= {"verdict": "right", "reviewed_at": checked}
    bad = next(r for r in db.tables[REVIEWS] if r["day"] == WEEK.isoformat())
    bad |= {"verdict": "wrong", "fixed_en": "A recall hurt it.", "fixed_ko": "리콜 때문이에요."}
    bad |= {"fixed_headline": "Tesla 8-K", "fixed_source_name": "SEC filing"}
    bad |= {"fixed_source_url": "https://www.sec.gov/Archives/x"}
    assert run_publish(db) == []

    (week,) = db.rows["accuracyWeeks", "", "all"]
    assert (week["right"], week["wrong"]) == (1, 1)
    (fix,) = db.rows["corrections", "", "ko"]
    assert (fix["said"], fix["fixed"]) == ("인도량 덕분에 올랐어요.", "리콜 때문이에요.")
    untouched, replaced = db.rows["stockWhy", "TSLA", "en"]
    assert untouched["easy"] == "It rose on deliveries."
    assert (replaced["easy"], replaced["basis"]) == ("A recall hurt it.", "official")

    before = dict(db.rows)
    run_publish(db)
    assert db.rows == before
