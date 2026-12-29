"""The web app's sample content must fit the models the pipeline saves with."""

import json
from pathlib import Path
from typing import Any

import pytest
from pydantic import ValidationError

from ant_pipeline.content_map import load_content_map
from ant_pipeline.content_models import PER_STOCK, WHOLE, clean
from ant_pipeline.store import MemoryStore, publish

# Written by `npm run sample:export` in apps/web; CI fails when it is out of date.
ROWS: list[dict[str, Any]] = json.loads(
    (Path(__file__).parent / "fixtures/sample_content.json").read_text(encoding="utf-8")
)


def test_every_piece_in_the_map_has_a_model_and_a_sample() -> None:
    names = set(load_content_map())
    assert names == PER_STOCK.keys() | WHOLE.keys() == {r["key"] for r in ROWS}
    assert not PER_STOCK.keys() & WHOLE.keys()


@pytest.mark.parametrize("row", ROWS, ids=lambda r: f"{r['key']}:{r['item']}:{r['locale']}")
def test_sample_content_passes_and_is_unchanged(row: dict[str, Any]) -> None:
    saved = clean(row["key"], row["value"])
    if row["key"] in ("numbers", "calendar"):  # times: 13:30:00Z either way
        saved = json.loads(json.dumps(saved).replace("+00:00", "Z"))
    assert saved == row["value"]


@pytest.mark.parametrize(
    ("key", "value", "item"),
    [
        ("stockPrices", {"price": -1, "changePct": 2}, "TSLA"),
        ("stockPrices", {"price": 1, "changePct": float("nan")}, "TSLA"),
        ("stockPrices", {"price": 1, "changePct": 2}, ""),
        ("mood", {"score": 140}, ""),
        ("mood", 40, "TSLA"),
        ("notInTheMap", 1, ""),
    ],
)
def test_broken_values_are_never_saved(key: str, value: object, item: str) -> None:
    store = MemoryStore()
    with pytest.raises((ValidationError, ValueError)):
        publish(store, key, value, item=item)
    assert store.rows == {}
