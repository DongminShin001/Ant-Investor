"""Choose the news about a company that matters to someone who holds its stock.

Most titles that name a big company are not about its business: shopping tips, reviews, a former
employee, another firm that sells on Amazon. A title must be about the company itself AND about
its business. When nothing passes, "no clear news" is the right answer; a weak story is not.
"""

from __future__ import annotations

import re
from collections.abc import Iterable

from .coverage import PRESS_RELEASES, Stock
from .fact_check import Headline, advice_in
from .headlines import JUNK, MAX_HEADLINES, NOT_NEWS, as_headlines
from .sources import Article

MIN_WORDS = 4
LEAD_WORDS = 3
"""A title is about the company when its name comes within the first few words."""
SAME_NEWS = 3
"""Titles that share this many telling words tell the same story."""

_SOFT = re.compile(
    # Reviews, tips, opinion, personal stories, big thoughts about AI and stock talk.
    r"\b(review(ed)?|hands-on|tested|how to|here's (how|what|why)|watch (the|this)|opinion|op-ed"
    r"|commentary|analysis|editorial|timeline|podcast|interview|quiz|explained"
    r"|what to (know|expect)"
    r"|career|years at|best|worst|coolest|favorite|discounts?|coupons?|% off|save \$|black friday"
    r"|analysts?|(buy|sell) rating|(raises|cuts|lifts) .* target|lowest price"
    r"|prime day|cyber monday|gift|deals? (on|for|of the)|wall street|investors?|traders?|trading"
    r"|stocks?|shares?|bulls?|bears?|valuation|market (cap|value)|prediction|predicts"
    r"|top company headlines|top markets headlines|live updates|movers|bbc sounds|preview"
    r"|rumou?rs?|leaks?|leaked|could be|might|premarket|after hours"
    r"|session wrap|today.s close|price actions?|technicals?|greedy|plunge|reasons to|vs)\b"
    r"|\b(falls?|rises?|drops?|jumps?|gains?|slides?|sinks?|soars?|tumbles?) (about |over )?\d+%"
    r"|\?|^[‘'\"“]|^(why|how|what|i|i'm|i've|we|my|you|your"
    r"|this|these|meet|inside|read|exclusive offer)\b"
    r"|\b(says?|warns?|thinks|believes|isn.t so sure)\b.*"
    r"\b(ai|humans?|people|era|jobs) (could|will)",
    re.IGNORECASE,
)
_SERIOUS = re.compile(
    # What moves a business: results, money, bosses, courts and governments.
    r"\b(earnings|results|quarter(ly)?|profits?|revenues?|sales|deliveries|shipments"
    r"|guidance|outlook|forecasts?"
    r"|q[1-4]|10-[qk]|acqui(re|res|red|sition)|merger|takeover|buyback|dividend|stock split"
    r"|layoffs?|lays off|job cuts|cuts? (\w+ ){0,4}jobs|buys"
    r"|buyouts?|steps? down|resign(s|ed)?|new ceo|ousted"
    r"|successor|sues?|sued|lawsuits?|court|judge|jury|verdict|settle(s|d|ment)?|fine[sd]?"
    r"|penalt(y|ies)|probes?|investigat\w+|subpoenas?|antitrust|monopoly|regulators?|sec|ftc|doj"
    r"|trial|credit rating|capex|compliance|recalls?|ban(s|ned)?|export|tariffs?|charge[sd]"
    r"|indict\w*"
    r"|fda|approv(es|ed|al)|authorizes|clinical|privacy|record sales|invests"
    r"|(deal|contract|partnership) with"
    r"|smuggling|congress|lawmakers|outage|breach|hack(ed|ers)?|strike|shortage|glut|fraud)\b",
    re.IGNORECASE,
)
_BUSINESS = re.compile(
    r"\b(deals?|contracts?|orders?|partner(s|ship)?|agree(s|d|ment)|invest(s|ed|ment|ments|ing)?"
    r"|stake|\w*billion|spending|growth|deliver(s|ies|ed)|(ends?|starts?|halts?) production"
    r"|factory|factories|plants?|data cent(er|re)s?|prices?|raises?|cuts?|expands?|expansion"
    r"|hir(es|ing)|shuts? down|demand|suppl(y|ies|iers?)|interim|appoints?|names|rent(s|al)?"
    r"|leas(e|es|ing)|robotaxis?|cybercabs?|approv(al|es|ed)|permit|licens(e|ing)"
    r"|launch(es|ed)|unveils|recover(s|ed)|removes|restrict(s|ed)|renews)\b",
    re.IGNORECASE,
)
_BEFORE = re.compile(
    # "former Amazon scientist", "sells on Amazon": the title is about others.
    r"\b(anti|former(ly)?|ex|on|from|via|through|at|like|than|joins?"
    r"|beyond|his|her|their|the \w+)[ -]$",
    re.IGNORECASE,
)
_AFTER = re.compile(
    # "Nvidia-backed", "Palantir alums", "Amazon coders": again somebody else.
    r"^(- | ?[ -](backed|like|style|powered|based|linked|owned)\b"
    r"| (\w+ )?(alum\w*|co-?founder|veterans?|engineers?|coders?"
    r"|employees?|workers? (say|share)|customers?|partners?"
    r"|suppliers?|rivals?|competitors?|users?|sellers?|researchers?|director|manager|scientist"
    r"|exec(utive)?|lab|apps?|accounts?|search(es)?|tv|music|watch|maps|messages|play|drive|docs"
    r"|photos|kindle|echo|storefront)\b"
    r"|\.com\b)",
    re.IGNORECASE,
)
_RESULTS = re.compile(
    r"\b(earnings|quarterly|10-[qk]|q[1-4]|(first|second|third|fourth)[ -]quarter|results"
    r"|revenues?|profits?)\b",
    re.IGNORECASE,
)
_SMALL_WORDS = re.compile(
    r"an?|and|are|as|at|be|but|by|for|from|has|have|in|into|is|its?|new|off?|on|or|over|said|says"
    r"|than|that|the|their|this|to|up|us|was|will|with|after|amid|about|more|ceo|company|reports?"
    r"|[mb]illion"
)


def _mentions(title: str, stock: Stock) -> list[int]:
    """Where the title names the company itself, counted in words before the name."""
    return [
        len(title[: m.start()].split())
        for m in re.finditer(rf"\b(?:{stock.subject})\b", title)
        if not _BEFORE.search(title[: m.start()]) and not _AFTER.search(title[m.end() :])
    ]


def worth(article: Article, stock: Stock) -> int:
    """How much a title matters to someone who holds the stock. 0 means: leave it out."""
    title = article.title
    if any(p.search(title) for p in (JUNK, NOT_NEWS, _SOFT)) or advice_in(title):
        return 0
    if len(title.split()) < MIN_WORDS:
        return 0  # a page name, not a headline
    places = _mentions(title, stock)
    if not places:
        return 0
    leads = min(places) < LEAD_WORDS
    if article.source in PRESS_RELEASES and min(places) > 0:
        return 0  # another company's advert
    if _SERIOUS.search(title):
        return 5 if 0 in places else 4 if leads else 2
    return 2 if leads and _BUSINESS.search(title) else 0


def _telling_words(title: str, stock: Stock) -> set[str]:
    words = re.findall(
        r"[a-z0-9$][a-z0-9$-]*", re.sub(rf"\b(?:{stock.subject})\b", " ", title).lower()
    )
    telling = {w[:6] for w in words if len(w) > 1 and not _SMALL_WORDS.fullmatch(w)}
    return telling | ({"(results)"} if _RESULTS.search(title) else set())


def _same_story(a: set[str], b: set[str]) -> bool:
    if "(results)" in a and "(results)" in b:
        return True  # a company reports its results once a quarter, and every site writes it up
    return len(a & b) >= min(SAME_NEWS, len(a), len(b))


def company_news(articles: Iterable[Article], stock: Stock) -> list[Headline]:
    """`articles` newest first. Each story once; what several sites report comes before what one
    site reports, then the newer one."""
    stories: list[tuple[set[str], list[tuple[int, Article]]]] = []
    for article in articles:
        value = worth(article, stock)
        if not value:
            continue
        words = _telling_words(article.title, stock)
        for told, members in stories:
            if _same_story(words, told):
                members.append((value, article))
                break
        else:
            stories.append((words, [(value, article)]))

    def rank(members: list[tuple[int, Article]]) -> int:
        sites = len({a.source for _, a in members})
        return max(v for v, _ in members) + min(sites - 1, 3)

    best = sorted((members for _, members in stories), key=rank, reverse=True)
    return as_headlines(max(members, key=lambda m: m[0])[1] for members in best[:MAX_HEADLINES])
