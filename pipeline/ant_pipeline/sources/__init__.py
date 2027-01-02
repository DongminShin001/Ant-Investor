"""Where the raw data comes from. Jobs only know the interfaces in this file, so a provider
can be replaced by writing one new class."""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime
from typing import Protocol

from ..content_models import CompanyReport, Filing


class SourceError(Exception):
    """A provider failed or sent something we do not trust. Never contains a key."""


class NotFound(SourceError):
    """The provider has nothing at this address."""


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


Series = list[tuple[date, float]]
"""Oldest first."""


@dataclass(frozen=True)
class RateRange:
    """The range the Fed keeps its rate in on one day, in percent."""

    day: date
    low: float
    high: float


@dataclass(frozen=True)
class StressDay:
    """Market stress on one day. 0 is normal, above 0 is more nervous than normal."""

    day: date
    total: float
    parts: dict[str, float]
    """What adds to the total (above 0) or takes from it (below 0)."""


class Economy(Protocol):
    """US economic numbers, from the agencies that make them."""

    def monthly(
        self, series_ids: Sequence[str], first_year: int, last_year: int
    ) -> dict[str, Series]:
        """Values by the month they are about. A month that was never published is left out."""

    def fed_range(self, start: date, end: date) -> list[RateRange]: ...

    def ten_year(self, today: date) -> Series: ...

    def won_per_dollar(self) -> Series: ...

    def stress(self) -> list[StressDay]: ...


class News(Protocol):
    def articles(self, start: datetime, end: datetime) -> list[Article]:
        """Everything the sites we trust published between two times, newest first."""


class Filings(Protocol):
    def latest(self, ticker: str, cik: int) -> list[Filing]:
        """The company's own official reports, newest first."""


class Reports(Protocol):
    def report(self, ticker: str, cik: int, today: date) -> CompanyReport:
        """The numbers of the company's newest quarterly or yearly report."""
