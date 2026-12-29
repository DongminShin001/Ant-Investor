"""Where the raw data comes from. Jobs only know the interfaces in this file, so a provider
can be replaced by writing one new class."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime
from typing import Protocol

from ..content_models import CompanyReport, Filing


class SourceError(Exception):
    """A provider failed or sent something we do not trust. Never contains a key."""


@dataclass(frozen=True)
class Bar:
    """One trading day."""

    time: date
    open: float
    high: float
    low: float
    close: float
    volume: int


@dataclass(frozen=True)
class Article:
    title: str
    source: str
    url: str
    seen_at: datetime


class Prices(Protocol):
    def daily(self, symbol: str, days: int) -> list[Bar]:
        """Split-adjusted daily bars, oldest first."""


class Economy(Protocol):
    def series(self, series_id: str, start: date, units: str = "lin") -> list[tuple[date, float]]:
        """Values, oldest first."""

    def next_release(self, release_id: int, today: date) -> date | None: ...


class News(Protocol):
    def articles(self, start: datetime, end: datetime) -> list[Article]:
        """Everything the sites we trust published between two times, newest first."""


class Filings(Protocol):
    def latest(self, ticker: str, cik: int) -> list[Filing]:
        """The company's own official reports, newest first."""


class Reports(Protocol):
    def report(self, ticker: str, cik: int, today: date) -> CompanyReport:
        """The numbers of the company's newest quarterly or yearly report."""
