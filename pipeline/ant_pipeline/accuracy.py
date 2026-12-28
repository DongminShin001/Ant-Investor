"""The public accuracy report: how often our explanations were right, checked by a person.

    python -m ant_pipeline.accuracy pick [--week 2026-12-21]    last week's sample and new reports
    (a person fills in `verdict` in the table explanation_reviews)
    python -m ant_pipeline.accuracy publish                     what has been checked

Both are safe to run every day (.github/workflows/accuracy.yml does): a week is sampled once.

Only randomly picked explanations count in the score. Explanations that readers reported are
checked and corrected too, but counting them would make the score say something else.
A week appears only when every random pick in it has a verdict, and every wrong one a correction.
"""

from __future__ import annotations

import argparse
import logging
import os
import random
import sys
from collections import Counter
from collections.abc import Mapping, Sequence
from datetime import UTC, date, datetime, timedelta
from itertools import product
from typing import Any, Literal, Protocol
from zoneinfo import ZoneInfo

from pydantic import BaseModel, ConfigDict, TypeAdapter

from .content_models import AccuracyWeek, Correction, StockWhy
from .fact_check import LANGS, Lang
from .store import Row, Store, SupabaseStore, make_row, make_word_rows, publish

log = logging.getLogger(__name__)

SAMPLE_SIZE = 20
CORRECTIONS_SHOWN = 50
TEXTS = ("stockWhy", "stockNews")
REVIEWS = "explanation_reviews"
REPORT_COUNTS = "explanation_report_counts"

Whys = Mapping[str, Sequence[StockWhy]]
"""Ticker -> its explained days."""


class Review(BaseModel):
    model_config = ConfigDict(extra="ignore")

    week: date
    ticker: str
    day: date
    picked_by: Literal["random", "report"]
    said_en: str
    said_ko: str
    headline: str | None = None
    source_url: str | None = None
    verdict: Literal["right", "partly", "wrong", "unclear"] | None = None
    fixed_en: str | None = None
    fixed_ko: str | None = None
    fixed_headline: str | None = None
    fixed_source_name: str | None = None
    fixed_source_url: str | None = None
    reviewed_at: datetime | None = None

    @property
    def is_fixed(self) -> bool:
        return self.verdict in ("partly", "wrong") and bool(self.fixed_en and self.fixed_ko)

    @property
    def is_done(self) -> bool:
        return self.verdict is not None and (self.verdict != "wrong" or self.is_fixed)


class ReportCount(BaseModel):
    ticker: str
    day: date
    reports: int


class Tables(Store, Protocol):
    def table_rows(self, table: str, params: dict[str, str]) -> list[dict[str, Any]]: ...

    def add_new(self, table: str, rows: list[dict[str, Any]], unique: str) -> None: ...


def monday(day: date) -> date:
    return day - timedelta(days=day.weekday())


def last_week(now: datetime) -> date:
    """Monday of the last finished week, in New York."""
    return monday(now.astimezone(ZoneInfo("America/New_York")).date()) - timedelta(days=7)


def _review(
    week: date, ticker: str, en: StockWhy, ko: StockWhy, by: Literal["random", "report"]
) -> Review:
    return Review(
        week=week,
        ticker=ticker,
        day=en.time,
        picked_by=by,
        said_en=en.easy,
        said_ko=ko.easy,
        headline=en.headline,
        source_url=en.headline_source.url if en.headline_source else None,
    )


def pick(
    week: date, en: Whys, ko: Whys, reports: Sequence[ReportCount], size: int = SAMPLE_SIZE
) -> list[Review]:
    """What a person should check: a random sample of the week, then anything readers reported."""
    korean = {(t, w.time): w for t, days in ko.items() for w in days}
    explained = {
        (t, w.time): (w, korean[t, w.time])
        for t, days in sorted(en.items())
        for w in days
        if (t, w.time) in korean
    }
    of_week = [key for key in explained if monday(key[1]) == week]
    # Seeded with the week, so running it twice picks the same ones.
    chosen = random.Random(week.isoformat()).sample(of_week, min(size, len(of_week)))
    reported = [(r.ticker, r.day) for r in reports]
    return [_review(week, t, *explained[t, d], "random") for t, d in chosen] + [
        _review(monday(d), t, *explained[t, d], "report")
        for t, d in reported
        # A later week's reports wait, or they could take a place in that week's random sample.
        if (t, d) in explained and (t, d) not in chosen and monday(d) <= week
    ]


def weekly_report(
    reviews: Sequence[Review], reports: Sequence[ReportCount]
) -> tuple[list[AccuracyWeek], list[date]]:
    """Finished weeks, newest first, and the weeks still waiting for a person."""
    reported: Counter[date] = Counter()
    for r in reports:
        reported[monday(r.day)] += r.reports
    done, waiting = [], []
    for week in sorted({r.week for r in reviews if r.picked_by == "random"}, reverse=True):
        picked = [r for r in reviews if r.week == week and r.picked_by == "random"]
        if not all(r.is_done for r in picked):
            waiting.append(week)
            continue
        n = Counter(r.verdict for r in picked)
        done.append(
            AccuracyWeek(
                start=week,
                right=n["right"],
                partly=n["partly"],
                wrong=n["wrong"],
                unclear=n["unclear"],
                reports=reported[week],
            )
        )
    return done, waiting


def corrections(reviews: Sequence[Review], lang: Lang) -> list[Correction]:
    fixed = [r for r in reviews if r.is_fixed and r.reviewed_at]
    fixed.sort(key=lambda r: (r.reviewed_at or datetime.min, r.ticker), reverse=True)
    return [
        Correction(
            ticker=r.ticker,
            time=r.day,
            said=r.said_en if lang == "en" else r.said_ko,
            fixed=(r.fixed_en if lang == "en" else r.fixed_ko) or "",
            corrected_at=(r.reviewed_at or datetime.min).date(),
        )
        for r in fixed[:CORRECTIONS_SHOWN]
    ]


def _corrected(why: StockWhy, r: Review, lang: Lang) -> StockWhy:
    text = (r.fixed_en if lang == "en" else r.fixed_ko) or ""
    source = None
    if r.fixed_headline and r.fixed_source_name and r.fixed_source_url:
        source = {"name": r.fixed_source_name, "url": r.fixed_source_url}
    official = bool(source and source["url"].startswith("https://www.sec.gov/"))
    return StockWhy.model_validate(
        {
            "time": why.time,
            "easy": text,
            "advanced": text,
            "headline": r.fixed_headline if source else None,
            "headline_source": source,
            "basis": "official" if official else "news" if source else "none",
        }
    )


def corrected_rows(store: Store, reviews: Sequence[Review]) -> list[Row]:
    """The stocks' explanations with every correction in place, in both languages."""
    rows = []
    fixes = {(r.ticker, r.day): r for r in reviews if r.is_fixed}
    for ticker in sorted({t for t, _ in fixes}):
        for key, lang in product(TEXTS, LANGS):
            days = _WHYS.validate_python(store.get(key, ticker, lang) or [])
            new = [
                _corrected(w, fixes[ticker, w.time], lang) if (ticker, w.time) in fixes else w
                for w in days
            ]
            if new != days:
                rows.append(make_row(key, new, item=ticker, locale=lang))
    return rows


_WHYS = TypeAdapter(list[StockWhy])
_REVIEWS = TypeAdapter(list[Review])
_COUNTS = TypeAdapter(list[ReportCount])


def _texts(db: Store, ticker: str, lang: Lang) -> list[StockWhy]:
    """Every AI text about a stock, one per day: why it moved, or else what was in the news."""
    days: dict[date, StockWhy] = {}
    for key in TEXTS:
        for text in _WHYS.validate_python(db.get(key, ticker, lang) or []):
            days.setdefault(text.time, text)
    return list(days.values())


def _reports(db: Tables) -> list[ReportCount]:
    return _COUNTS.validate_python(db.table_rows(REPORT_COUNTS, {"order": "ticker,day"}))


def run_pick(db: Tables, week: date) -> int:
    tickers = [t["ticker"] for t in db.get("tickers", "", "all") or []]
    whys: dict[Lang, dict[str, list[StockWhy]]] = {
        lang: {t: _texts(db, t, lang) for t in tickers} for lang in LANGS
    }
    # A second sample would add explanations written since, and make the first one less random.
    sampled = db.table_rows(
        REVIEWS, {"week": f"eq.{week}", "picked_by": "eq.random", "order": "id"}
    )
    size = 0 if sampled else SAMPLE_SIZE
    picked = pick(week, whys["en"], whys["ko"], _reports(db), size)
    columns = {"verdict", "reviewed_at"} | {f for f in Review.model_fields if f[:6] == "fixed_"}
    db.add_new(REVIEWS, [r.model_dump(mode="json", exclude=columns) for r in picked], "ticker,day")
    return len(picked)


def run_publish(db: Tables) -> list[date]:
    """Publish the finished weeks and corrections. Returns the weeks still waiting."""
    reviews = _REVIEWS.validate_python(db.table_rows(REVIEWS, {"order": "id"}))
    weeks, waiting = weekly_report(reviews, _reports(db))
    # The explanations change together with the list that says they were changed.
    db.save(
        [
            *corrected_rows(db, reviews),
            *make_word_rows("corrections", {lang: corrections(reviews, lang) for lang in LANGS}),
        ]
    )
    publish(db, "accuracyWeeks", weeks)
    return waiting


def main() -> int:
    logging.basicConfig(level=logging.INFO)
    parser = argparse.ArgumentParser(prog="ant_pipeline.accuracy")
    parser.add_argument("step", choices=["pick", "publish"])
    parser.add_argument("--week", type=date.fromisoformat, help="any day of the week to check")
    args = parser.parse_args()
    db = SupabaseStore(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SECRET_KEY"])
    if args.step == "pick":
        week = monday(args.week) if args.week else last_week(datetime.now(UTC))
        log.info("Week of %s: %d explanations to check.", week, run_pick(db, week))
    else:
        for week in run_publish(db):
            log.warning("Week of %s is not published: some explanations are not checked.", week)
    return 0


if __name__ == "__main__":
    sys.exit(main())
