"""Choose which headlines may explain a move: about the subject, and each story once."""

from __future__ import annotations

import re
from collections.abc import Callable, Iterable
from datetime import date, datetime

from .fact_check import Headline
from .market_calendar import closing_time, previous_open
from .sources import Article

MAX_HEADLINES = 8
SAME_STORY = 0.6
"""Share of words two titles have in common before we call them the same story."""


def window(day: date) -> tuple[datetime, datetime]:
    """From the close before to this day's close: later news cannot explain the move."""
    return closing_time(previous_open(day)), closing_time(day)


def _words(title: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", title.lower()))


def choose(articles: Iterable[Article], is_subject: Callable[[str], bool]) -> list[Headline]:
    chosen: list[Article] = []
    for article in articles:
        words = _words(article.title)
        if not words or not is_subject(article.title):
            continue
        others = [_words(c.title) for c in chosen]
        if any(len(words & o) / len(words | o) >= SAME_STORY for o in others):
            continue
        chosen.append(article)
        if len(chosen) == MAX_HEADLINES:
            break
    return [
        Headline(id=f"h{i}", title=a.title, source=a.source, url=a.url, published_at=a.seen_at)
        for i, a in enumerate(chosen, 1)
    ]
