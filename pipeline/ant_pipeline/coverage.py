"""The stocks and funds we follow. Adding a stock here is all it takes to cover it."""

from __future__ import annotations

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class Stock:
    ticker: str
    name: str
    sector: str
    """A name from `TickerInfo.sector` in content_models.py."""
    cik: int
    """The SEC's number for the company."""
    subject: str
    """Regex a headline must match to count as news about this company, not a mention."""

    def is_subject_of(self, title: str) -> bool:
        return re.search(rf"\b(?:{self.subject})\b", title) is not None


STOCKS: tuple[Stock, ...] = (
    Stock("TSLA", "Tesla", "autos", 1318605, r"Tesla|TSLA"),
    Stock("NVDA", "NVIDIA", "semis", 1045810, r"Nvidia|NVIDIA|NVDA"),
    Stock("AAPL", "Apple", "consumerTech", 320193, r"Apple|AAPL|iPhone"),
    Stock("MSFT", "Microsoft", "software", 789019, r"Microsoft|MSFT"),
    Stock(
        "AMZN",
        "Amazon",
        "ecommerce",
        1018724,
        r"(?<!Brazil['’]s )(?<!in the )Amazon(?! (?:rain|river|basin|in Brazil|tribe))|AMZN",
    ),
    Stock(
        "GOOGL",
        "Alphabet",
        "internet",
        1652044,
        r"Alphabet|Google|GOOGL?",
    ),
    Stock("META", "Meta", "social", 1326801, r"Meta|META|Facebook"),
    Stock("AVGO", "Broadcom", "semis", 1730168, r"Broadcom|AVGO"),
    Stock("PLTR", "Palantir", "software", 1321655, r"Palantir|PLTR"),
    Stock("AMD", "AMD", "semis", 2488, r"AMD|Advanced Micro Devices"),
)

FUNDS: dict[str, str] = {"spy": "SPY", "qqq": "QQQ", "dia": "DIA", "iwm": "IWM"}
"""Index name on the site -> the fund we measure it with. Index levels themselves need their
own licence, so we show the fund and say so."""

MARKET = "SPY"
MARKET_SUBJECT = re.compile(
    r"\b(?:Wall Street|Wall St|[Ss]tocks|S&P 500|Nasdaq|Dow|[Ss]tock [Mm]arket)\b"
)

_ECONOMY = re.compile(
    r"\b(?:Fed|Federal Reserve|FOMC|[Ii]nflation|[Ii]nterest [Rr]ates?|[Jj]obs [Rr]eport|[Hh]iring"
    r"|[Uu]nemployment|[Jj]obless [Cc]laims|[Tt]ariffs?|[Ee]conomy|GDP|[Rr]ecession"
    r"|[Mm]ortgage [Rr]ates?|[Cc]onsumer (?:[Pp]rices|[Ss]pending|[Cc]onfidence|[Ss]entiment)"
    r"|[Rr]etail [Ss]ales|[Tt]reasury [Yy]ields?)\b"
)
_AMERICAN = re.compile(r"\b(?:US|America(?:ns?)?|Fed|Federal Reserve|White House|Trump)\b|\bU\.S\.")
_ABROAD = re.compile(
    r"\b(?:UK|Brit(?:ain|ish)|Bank of|ECB|Euro(?:zone|pe|pean)?|German[y]?|France|French|Ital\w+"
    r"|Chin(?:a|ese)|Japan(?:ese)?|India(?:n)?|Canad(?:a|ian)|Mexic\w+|Brazil\w*|Argentin\w+"
    r"|Austral\w+|Turk\w+|Russia\w*|Korea\w*|Swiss|Swed\w+|Africa\w*|Nigeria\w*|Pakistan\w*)\b"
)


def is_us_economy(title: str) -> bool:
    """News about the US economy, for the home page of a site without prices."""
    if not _ECONOMY.search(title):
        return False
    return _AMERICAN.search(title) is not None or _ABROAD.search(title) is None


NEWS_SITES: dict[str, str] = {
    "reuters.com": "Reuters",
    "apnews.com": "AP News",
    "cnbc.com": "CNBC",
    "bloomberg.com": "Bloomberg",
    "wsj.com": "The Wall Street Journal",
    "ft.com": "Financial Times",
    "nytimes.com": "The New York Times",
    "marketwatch.com": "MarketWatch",
    "barrons.com": "Barron's",
    "investors.com": "Investor's Business Daily",
    "finance.yahoo.com": "Yahoo Finance",
    "businessinsider.com": "Business Insider",
    "forbes.com": "Forbes",
    "fortune.com": "Fortune",
    "cnn.com": "CNN",
    "cbsnews.com": "CBS News",
    "nbcnews.com": "NBC News",
    "npr.org": "NPR",
    "theguardian.com": "The Guardian",
    "axios.com": "Axios",
    "techcrunch.com": "TechCrunch",
    "theverge.com": "The Verge",
    "arstechnica.com": "Ars Technica",
    "bbc.com": "BBC",
    "bbc.co.uk": "BBC",
    "foxbusiness.com": "Fox Business",
    "latimes.com": "Los Angeles Times",
    "aljazeera.com": "Al Jazeera",
    "channelnewsasia.com": "CNA",
    "morningstar.com": "Morningstar",
    "rttnews.com": "RTTNews",
    "investinglive.com": "investingLive",
    "siliconangle.com": "SiliconANGLE",
    "digitimes.com": "DIGITIMES",
    # Press releases: what companies themselves announce.
    "prnewswire.com": "PR Newswire",
    "globenewswire.com": "GlobeNewswire",
    "businesswire.com": "Business Wire",
}
"""Only headlines from these sites can be cited as a reason."""

PRESS_RELEASES = frozenset({"PR Newswire", "GlobeNewswire", "Business Wire"})
"""Anyone can pay to publish here, so a release counts only as news about its own sender."""
