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
    search: str
    """What to search the news for, in GDELT's query language."""
    cik: int
    """The SEC's number for the company."""
    subject: str
    """Regex a headline must match to count as news about this company, not a mention."""

    def is_subject_of(self, title: str) -> bool:
        return re.search(rf"\b(?:{self.subject})\b", title) is not None


STOCKS: tuple[Stock, ...] = (
    Stock("TSLA", "Tesla", "autos", '"tesla"', 1318605, r"Tesla|TSLA"),
    Stock("NVDA", "NVIDIA", "semis", '"nvidia"', 1045810, r"Nvidia|NVIDIA|NVDA"),
    Stock(
        "AAPL", "Apple", "consumerTech", '("apple stock" OR "iphone")', 320193, r"Apple|AAPL|iPhone"
    ),
    Stock("MSFT", "Microsoft", "software", '"microsoft"', 789019, r"Microsoft|MSFT"),
    Stock(
        "AMZN", "Amazon", "ecommerce", '"amazon"', 1018724, r"Amazon(?! (?:rain|river|basin))|AMZN"
    ),
    Stock(
        "GOOGL",
        "Alphabet",
        "internet",
        '("alphabet" OR "google")',
        1652044,
        r"Alphabet|Google|GOOGL?",
    ),
    Stock(
        "META", "Meta", "social", '("meta platforms" OR "facebook")', 1326801, r"Meta|META|Facebook"
    ),
    Stock("AVGO", "Broadcom", "semis", '"broadcom"', 1730168, r"Broadcom|AVGO"),
    Stock("PLTR", "Palantir", "software", '"palantir"', 1321655, r"Palantir|PLTR"),
    Stock("AMD", "AMD", "semis", '"advanced micro devices"', 2488, r"AMD|Advanced Micro Devices"),
)

FUNDS: dict[str, str] = {"spy": "SPY", "qqq": "QQQ", "dia": "DIA", "iwm": "IWM"}
"""Index name on the site -> the fund we measure it with. Index levels themselves need their
own licence, so we show the fund and say so."""

MARKET = "SPY"
MARKET_SEARCH = '("stock market" OR "wall street")'
MARKET_SUBJECT = re.compile(
    r"\b(?:Wall Street|Wall St|[Ss]tocks|S&P 500|Nasdaq|Dow|[Ss]tock [Mm]arket)\b"
)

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
}
"""Only headlines from these sites can be cited as a reason."""
