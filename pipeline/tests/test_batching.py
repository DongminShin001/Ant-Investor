import pytest

from ant_pipeline.batching import chunk


def test_chunk_sizes() -> None:
    tickers = [f"T{i}" for i in range(45)]
    assert [len(b) for b in chunk(tickers)] == [20, 20, 5]


def test_chunk_empty() -> None:
    assert list(chunk([])) == []


def test_chunk_rejects_zero() -> None:
    with pytest.raises(ValueError):
        list(chunk(["A"], 0))
