"""Split tickers into batches so one AI call covers many stocks."""

from __future__ import annotations

from collections.abc import Iterator, Sequence

DEFAULT_BATCH_SIZE = 20


def chunk(items: Sequence[str], size: int = DEFAULT_BATCH_SIZE) -> Iterator[list[str]]:
    if size < 1:
        raise ValueError("size must be >= 1")
    for i in range(0, len(items), size):
        yield list(items[i : i + size])
