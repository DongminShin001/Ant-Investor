from datetime import UTC, datetime

import pytest
from pydantic import ValidationError

from ant_pipeline.schemas import BatchResult, PriceSnapshot, Sentiment, StockSummary

GOOD = {
    "ticker": "NVDA",
    "easy_summary": "Chip demand news lifted the stock.",
    "advanced_summary": "Shares rose after reports of strong data-center orders.",
    "drivers": ["Data-center orders", " "],
    "sentiment": "bullish",
}


def test_valid_summary_parses_and_cleans_drivers() -> None:
    s = StockSummary.model_validate(GOOD)
    assert s.sentiment is Sentiment.BULLISH
    assert s.drivers == ["Data-center orders"]


@pytest.mark.parametrize(
    "patch",
    [
        {"ticker": "nvda"},
        {"sentiment": "moon"},
        {"easy_summary": "short"},
        {"drivers": []},
        {"drivers": ["  "]},
        {"extra_field": 1},
    ],
)
def test_bad_ai_output_is_rejected(patch: dict[str, object]) -> None:
    with pytest.raises(ValidationError):
        StockSummary.model_validate({**GOOD, **patch})


def test_batch_result_from_json() -> None:
    raw = BatchResult.model_validate_json(
        '{"summaries": [' + StockSummary.model_validate(GOOD).model_dump_json() + "]}"
    )
    assert raw.tickers() == {"NVDA"}


def test_price_snapshot_rejects_zero_price() -> None:
    with pytest.raises(ValidationError):
        PriceSnapshot(ticker="AAPL", price=0, change_pct=0, volume=1, captured_at=datetime.now(UTC))
