"""Choose which headlines may explain a move: about the subject, about something that can move a
price, the most telling first, and each story once."""

from __future__ import annotations

import re
from collections.abc import Callable, Iterable
from datetime import date, datetime

from .fact_check import Headline, advice_in
from .market_calendar import closing_time, previous_open
from .sources import Article

MAX_HEADLINES = 8
SAME_STORY = 0.6
"""Share of words two titles have in common before we call them the same story."""

JUNK = re.compile(
    # Pages that are not news, adverts by law firms, and opinions on what to buy.
    r"\bstock (quotes?|price|forecasts?)\b.*(\||chart|quote|forecast)|earnings call transcript"
    r"|(investor|shareholder|class action|deadline|stockholder)s? (alert|notice|reminder|update)"
    r"|law (firm|offices)|\bLLP\b|substantial losses|lead plaintiff|encourage[sd]? .* contact"
    r"|securities (laws?|fraud|class)|news and videos"
    r"|stocks? (to|that) (buy|watch|own|sell|hold)|\b(buy|sell|hold)\?|best .*stocks|no-brainer"
    r"|jim cramer|price target|buy point|\b(is|are) .* (a )?(buy|sell)\b|should you (buy|sell)",
    re.IGNORECASE,
)
NOT_NEWS = re.compile(
    # Lists, shopping tips, personal stories, live tickers, daily rate tables and forecasts.
    r"analyst calls|^\d+ (ways|tips|things)|see the list"
    r"|stock market today|\(live\b|headed for|\bbest (ones|for|of|\d+)|\b\d+ best\b"
    r"|^(i|i'm|i've|my)\b|\bi('ve| have) (spent|tested|tried)"
    r"|\b(jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)\w*\.? \d{1,2}, 20\d\d$",
    re.IGNORECASE,
)
_MOVE = re.compile(
    r"\b(soar|jump|surge|rall(y|ies)|climb|gain|rise|rose|pop|rocket|spike|skyrocket|boost|lift"
    r"|plunge|plummet|fall|fell|sink|sank|tumble|crash|drop|slide|slid|tank|slump|dive|dip"
    r"|crater|rout|nosedive|freefall|hammer|punish|sell-?off|stun)(s|es|ed|ing|ning|ping)?\b",
    re.IGNORECASE,
)
_SHARES = re.compile(r"\b(stocks?|shares?|market (value|cap)|investors?|wall street)\b", re.I)
_EVENT = re.compile(
    r"\b(earnings|results|quarter(ly)?|forecasts?|guidance|outlook|revenues?|profits?|sales|loss(es)?"
    r"|deliver(y|ies)|subscribers|users|demand|orders|deal|acqui(re|res|red|sition)|merger"
    r"|buys|agree[sd]? to buy"
    r"|takeover|contracts?|partnership|ceo|cfo|chief executive|resigns?|layoffs?|job cuts|cuts?"
    r"|dividend|buyback|split|lawsuit|sues?|sued|court|judge|fine[ds]?|probe|investigat\w+"
    r"|antitrust|regulators?|recalls?|ban(s|ned)?|export|tariffs?|approv\w+|outage|breach|hack\w*"
    r"|upgrades?|downgrade[sd]?|analysts?|warn(s|ed|ing)?|inflation|fed|rates?|jobs report)\b",
    re.IGNORECASE,
)
_CAUSE = re.compile(r"\b(after|on|as|amid|following|because|why|blam\w+|over|sends?)\b", re.I)
MIN_SCORE = 2


def window(day: date) -> tuple[datetime, datetime]:
    """From the close before to this day's close: later news cannot explain the move."""
    return closing_time(previous_open(day)), closing_time(day)


def score(title: str) -> int:
    """How likely a title is to say why a price moved. Below MIN_SCORE it cannot: a review of a
    new phone is about the company, but it must not count as "there was news"."""
    if JUNK.search(title) or advice_in(title):
        return 0
    moved = bool(_MOVE.search(title) and _SHARES.search(title))
    event = bool(_EVENT.search(title))
    if not moved and not event:
        return 0
    return 3 * moved + 2 * event + bool(_CAUSE.search(title))


def news_score(title: str) -> int:
    """For the economy news on pages without prices: an event comes first (3), a title that is
    only about share prices is left out (0). Companies have their own rules: company_news.py."""
    if JUNK.search(title) or NOT_NEWS.search(title) or advice_in(title):
        return 0
    event = bool(_EVENT.search(title))
    if not event and _SHARES.search(title):
        return 0
    return 1 + 2 * event


def _words(title: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", title.lower()))


def choose(
    articles: Iterable[Article],
    is_subject: Callable[[str], bool],
    rate: Callable[[str], int] = score,
    at_least: int = MIN_SCORE,
) -> list[Headline]:
    """`articles` newest first; between equally telling titles the newer one wins."""
    chosen: list[Article] = []
    for article in sorted(articles, key=lambda a: -rate(a.title)):
        if rate(article.title) < at_least:
            break
        words = _words(article.title)
        if not is_subject(article.title):
            continue
        others = [_words(c.title) for c in chosen]
        if any(len(words & o) / len(words | o) >= SAME_STORY for o in others):
            continue
        chosen.append(article)
        if len(chosen) == MAX_HEADLINES:
            break
    return as_headlines(chosen)


def as_headlines(articles: Iterable[Article]) -> list[Headline]:
    return [
        Headline(id=f"h{i}", title=a.title, source=a.source, url=a.url, published_at=a.seen_at)
        for i, a in enumerate(articles, 1)
    ]
