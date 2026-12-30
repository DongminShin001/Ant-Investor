"""The shape of every piece of content, checked before anything is saved.

Mirrors apps/web/src/content/types.ts. tests/test_content_models.py loads the web
app's sample content through these models, so the two cannot drift apart.
"""

from __future__ import annotations

from datetime import date, datetime
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, model_validator
from pydantic.alias_generators import to_camel

from .coverage import NoHealth

Trend = Literal["up", "side", "down"]
Ticker = Annotated[str, Field(pattern=r"^[A-Z0-9.\-]{1,12}$")]
Text = Annotated[str, Field(min_length=1, max_length=1200)]
Month = Annotated[str, Field(pattern=r"^\d{4}-\d{2}$")]
NumberKey = Literal[
    "cpi", "coreCpi", "fed", "t10", "jobs", "payrolls", "sentiment", "vix", "usdkrw"
]
CalendarKey = Literal["cpi", "jobs", "fed", "retail", "gdp", "spending"]
JobKey = Literal["prices", "market", "numbers", "news", "filings", "health", "why"]


class _Piece(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        alias_generator=to_camel,
        populate_by_name=True,
        allow_inf_nan=False,
        str_strip_whitespace=True,
    )


class TickerInfo(_Piece):
    ticker: Ticker
    name: str = Field(min_length=1)
    sector: Literal[
        "semis",
        "autos",
        "consumerTech",
        "software",
        "ecommerce",
        "internet",
        "social",
        "space",
        "quantum",
        "finance",
        "health",
        "retail",
        "energy",
        "media",
    ]
    no_health: NoHealth | None = None


class StockPrice(_Piece):
    price: float = Field(gt=0)
    change_pct: float = Field(ge=-100, le=1000)


class Candle(_Piece):
    time: date
    open: float = Field(gt=0)
    high: float = Field(gt=0)
    low: float = Field(gt=0)
    close: float = Field(gt=0)
    volume: int = Field(ge=0)


class HeadlineSource(_Piece):
    name: str = Field(min_length=1)
    url: str = Field(pattern=r"^https?://")


class StockWhy(_Piece):
    time: date
    easy: str = Field(min_length=1, max_length=200)
    advanced: Text
    headline: str | None
    headline_source: HeadlineSource | None
    basis: Literal["official", "news", "none"]
    """Where the reason comes from: a company filing, a news report, or nothing but numbers."""

    @model_validator(mode="after")
    def _basis_needs_a_headline(self) -> StockWhy:
        if (self.basis == "none") != (self.headline is None):
            raise ValueError("a reason has a source exactly when it has a headline")
        return self


class Filing(_Piece):
    form: Literal["8-K", "10-K", "10-Q", "DEF 14A"]
    items: list[Annotated[str, Field(pattern=r"^\d\.\d{2}$")]]
    filed_at: datetime
    url: str = Field(pattern=r"^https://www\.sec\.gov/")


class NewsItem(_Piece):
    title: str = Field(min_length=1)
    source: str = Field(min_length=1)
    url: str = Field(pattern=r"^https?://")
    published_at: datetime


class DayHeadlines(_Piece):
    day: date
    """The US market day: news from the close before it to its own close."""
    items: list[NewsItem] = Field(max_length=8)
    """Empty = the news was read and had nothing about it."""


class AccuracyWeek(_Piece):
    start: date
    right: int = Field(ge=0)
    partly: int = Field(ge=0)
    wrong: int = Field(ge=0)
    unclear: int = Field(ge=0)
    reports: int = Field(ge=0)


class Correction(_Piece):
    ticker: Ticker
    time: date
    said: Text
    fixed: str = Field(min_length=1, max_length=200)
    corrected_at: date


class Check(_Piece):
    key: Literal["volume", "news", "market", "trend", "rsi", "short"]
    status: Literal["strong", "weak", "warn", "neutral"]
    value: bool | float


class StockMoveType(_Piece):
    time: date
    change_pct: float
    kind: Literal[
        "news",
        "shortCover",
        "oversoldBounce",
        "trendUp",
        "market",
        "lowVolume",
        "profitTaking",
        "normal",
    ]
    scope: Literal["market", "both", "stock", "small"]
    checks: list[Check]


class StockWeather(_Piece):
    trend: Trend
    vs_ma200_pct: float = Field(alias="vsMa200Pct")
    months_on_side: int = Field(ge=0)
    above_ma200: bool = Field(alias="aboveMa200")
    low52: float
    high52: float
    pos52: float = Field(ge=0, le=1)
    change1y_pct: float = Field(alias="change1yPct")


class ValueCheck(_Piece):
    level: Literal["cheap", "usual", "pricey"]
    vs_avg1y_pct: float = Field(alias="vsAvg1yPct")
    from_high_pct: float
    pe: float
    pe_avg5y: float = Field(alias="peAvg5y")


class Grade(_Piece):
    value: float
    status: Literal["good", "ok", "weak"]


class Health(_Piece):
    growth: Grade
    margin: Grade
    debt: Grade


class CompanyReport(_Piece):
    """Dollar amounts from a company's own report. Money in and out covers 12 months."""

    period_end: date
    filed_at: date
    form: Literal["10-K", "10-Q"]
    url: str = Field(pattern=r"^https://www\.sec\.gov/")
    revenue: int = Field(gt=0)
    revenue_before: int = Field(gt=0)
    """The 12 months before."""
    operating_income: int
    """Profit from the business itself, before interest, taxes and gains on investments."""
    owed: int = Field(ge=0)
    owed_is_everything: bool
    """False: `owed` is loans and bonds. True: all liabilities, as the report lists no loans."""
    equity: int = Field(gt=0)


class StockHealth(CompanyReport, Health):
    """The numbers and how our rules grade them."""


class IndexQuote(_Piece):
    key: Literal["spy", "qqq", "dia", "iwm", "vix", "us10y", "gold", "oil", "usdkrw"]
    value: float
    change_pct: float


class MarketHistory(_Piece):
    days: list[date] = Field(min_length=1)
    closes: list[float] = Field(min_length=1)


class MarketWeather(_Piece):
    date: date
    trend: Trend
    above_ma200: bool = Field(alias="aboveMa200")
    months_on_side: int = Field(ge=0)


class DayText(_Piece):
    date: date
    text: Text


class MacroNumber(_Piece):
    key: NumberKey
    category: Literal["prices", "rates", "jobs", "economy", "market"]
    value: str = Field(min_length=1)
    previous: str = Field(min_length=1)
    next: datetime | None
    event: CalendarKey | None = None


class ReleaseResult(_Piece):
    number: NumberKey
    value: str = Field(min_length=1)
    before: str = Field(min_length=1)


class LastRelease(_Piece):
    date: datetime
    results: list[ReleaseResult]
    """Empty when the agency's numbers are not on our site, or not out yet."""


class CalendarEvent(_Piece):
    key: CalendarKey
    impact: Literal["high", "medium", "low"]
    next: datetime
    last: LastRelease | None


class MoodPart(_Piece):
    key: Literal["credit", "stocks", "safeAssets", "funding", "swings"]
    value: float


class Mood(_Piece):
    date: date
    score: int = Field(ge=0, le=100)
    week_ago: int = Field(ge=0, le=100)
    stress: float
    parts: list[MoodPart]


class DayMove(_Piece):
    date: date
    pct: float


class WeekSummary(_Piece):
    start: date
    pct: float
    trend: Trend


class WeekMoves(_Piece):
    start: date
    days: list[DayMove] = Field(min_length=1, max_length=5)
    last_week: WeekSummary


class WeekLines(_Piece):
    days: dict[date, Text]
    last_week: list[Text]


class MonthMove(_Piece):
    month: Month
    pct: float
    trend: Trend


class YearMove(_Piece):
    year: int
    pct: float
    trend: Trend


class YearLine(_Piece):
    year: int
    text: Text


class BigMove(_Piece):
    active: bool
    date: date
    sp500_pct: float = Field(alias="sp500Pct")
    from_peak_pct: float
    from_: Trend = Field(alias="from")
    to: Trend


class JobStatus(_Piece):
    key: JobKey
    state: Literal["ok", "partial", "failed", "off"]
    last_try: datetime
    last_success: datetime | None
    day: date | None
    due_by: datetime | None
    failed: list[str]


class Problem(_Piece):
    job: JobKey
    start: datetime
    end: datetime | None
    failed: list[str]


class DataStatus(_Piece):
    jobs: list[JobStatus]
    problems: list[Problem]


PER_STOCK: dict[str, TypeAdapter[Any]] = {
    "stockPrices": TypeAdapter(StockPrice),
    "stockHistory": TypeAdapter(list[Candle]),
    "stockWhy": TypeAdapter(list[StockWhy]),
    "stockNews": TypeAdapter(list[StockWhy]),
    "stockHeadlines": TypeAdapter(DayHeadlines),
    "stockMoveType": TypeAdapter(list[StockMoveType]),
    "stockFilings": TypeAdapter(list[Filing]),
    "stockWeather": TypeAdapter(StockWeather),
    "stockHealth": TypeAdapter(StockHealth),
    "stockValue": TypeAdapter(ValueCheck),
}
"""Saved as one row per ticker; the model is for one ticker's value."""

WHOLE: dict[str, TypeAdapter[Any]] = {
    "tickers": TypeAdapter(list[TickerInfo]),
    "accuracyWeeks": TypeAdapter(list[AccuracyWeek]),
    "corrections": TypeAdapter(list[Correction]),
    "indices": TypeAdapter(list[IndexQuote]),
    "marketHistory": TypeAdapter(MarketHistory),
    "marketWeather": TypeAdapter(MarketWeather),
    "marketSentence": TypeAdapter(DayText),
    "marketNews": TypeAdapter(DayText),
    "marketHeadlines": TypeAdapter(DayHeadlines),
    "weekTakeaways": TypeAdapter(Annotated[list[Text], Field(min_length=1, max_length=3)]),
    "mood": TypeAdapter(Mood),
    "numbers": TypeAdapter(list[MacroNumber]),
    "numberNotes": TypeAdapter(dict[NumberKey, Text]),
    "calendar": TypeAdapter(list[CalendarEvent]),
    "weekMoves": TypeAdapter(WeekMoves),
    "weekLines": TypeAdapter(WeekLines),
    "monthMoves": TypeAdapter(list[MonthMove]),
    "monthLines": TypeAdapter(dict[Month, Text]),
    "yearMove": TypeAdapter(YearMove),
    "yearLine": TypeAdapter(YearLine),
    "bigMove": TypeAdapter(BigMove),
    "bigMoveSentence": TypeAdapter(DayText),
    "dataStatus": TypeAdapter(DataStatus),
}
"""Saved as one row (per language, for words)."""


def clean(key: str, value: object) -> Any:
    """Check one value and return it as plain JSON, the way the web app reads it."""
    adapter = PER_STOCK.get(key) or WHOLE[key]
    checked = adapter.validate_python(value)
    # exclude_unset keeps optional fields that were never given (e.g. `event`) out of the JSON.
    return adapter.dump_python(checked, mode="json", by_alias=True, exclude_unset=True)
