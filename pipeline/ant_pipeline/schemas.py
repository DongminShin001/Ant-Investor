"""Data contracts for the pipeline.

Every AI response is parsed into these models before it is saved. If the model
returns something that does not fit, the batch is retried or sent to the
dead-letter queue, so bad output never reaches users.

StockSummary mirrors apps/web/src/lib/types.ts. Keep them in sync.
"""

from __future__ import annotations

from datetime import date, datetime
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field, field_validator

TICKER_PATTERN = r"^[A-Z0-9.\-]{1,12}$"


class Sentiment(StrEnum):
    BULLISH = "bullish"
    BEARISH = "bearish"
    NEUTRAL = "neutral"


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class PriceSnapshot(_Strict):
    """One price observation from the fetcher (yfinance in the prototype)."""

    ticker: str = Field(pattern=TICKER_PATTERN)
    price: float = Field(gt=0)
    change_pct: float = Field(ge=-100, le=1000)
    volume: int = Field(ge=0)
    avg_volume_20d: int | None = Field(default=None, ge=0)
    captured_at: datetime


class StockSummary(_Strict):
    """What the AI writes for one ticker, and what the web app shows."""

    ticker: str = Field(pattern=TICKER_PATTERN)
    easy_summary: str = Field(min_length=10, max_length=200)
    advanced_summary: str = Field(min_length=20, max_length=1200)
    drivers: list[str] = Field(min_length=1, max_length=5)
    sentiment: Sentiment

    @field_validator("drivers")
    @classmethod
    def _drivers_not_blank(cls, v: list[str]) -> list[str]:
        cleaned = [d.strip() for d in v if d.strip()]
        if not cleaned:
            raise ValueError("drivers must contain at least one non-empty item")
        return cleaned


class BatchResult(_Strict):
    """The whole JSON object the AI returns for one batch of tickers."""

    summaries: list[StockSummary] = Field(min_length=1, max_length=25)

    def tickers(self) -> set[str]:
        return {s.ticker for s in self.summaries}


class MacroIndicator(_Strict):
    """A macro series point, e.g. CPI or the 10Y yield from FRED."""

    series_id: str = Field(min_length=1, max_length=40)
    value: float
    observed_on: date


class EconEvent(_Strict):
    """One economic calendar event (Finnhub)."""

    event: str = Field(min_length=1, max_length=200)
    country: str = Field(min_length=2, max_length=3)
    scheduled_at: datetime
    impact: str | None = None
