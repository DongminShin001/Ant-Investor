"""The stocks and funds we follow. A new stock goes here, in `apps/web/src/lib/universe.ts` (Korean
name and search words) and in the sample (`apps/web/src/content/sample/stocks.ts`).

Only US companies: foreign ones such as TSMC file other forms with the SEC, which we don't read."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Literal

NoHealth = Literal["finance", "noProfitLine", "new"]
"""Why there is no company health for a stock. "finance": loans are a bank's or insurer's business,
so our rules would mislead. "noProfitLine": its reports have no operating profit. "new": listed too
recently for two years of reports or a long price history. Both are still tried, and shown as soon
as they work."""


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
    no_health: NoHealth | None = None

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
    # The rest of the 20 most valuable US companies on 2026-12-28.
    Stock("SPCX", "SpaceX", "space", 1181412, r"SpaceX|SPCX|Starlink", "new"),
    Stock("ANT", "Anthropic", "software", 2130357, r"Anthropic", "new"),
    Stock(
        "BRK.B",
        "Berkshire Hathaway",
        "finance",
        1067983,
        # Not the English county, and not its estate agents.
        r"Berkshire Hathaway(?! (?:HomeServices|Home Services))|Berkshire['’]s|BRK[.-]?[AB]",
        "finance",
    ),
    # Not everyone called Lilly.
    Stock("LLY", "Eli Lilly", "health", 59478, r"Eli Lilly|Lilly['’]s|LLY", "noProfitLine"),
    Stock("WMT", "Walmart", "retail", 104169, r"Walmart|WMT"),
    Stock("MU", "Micron", "semis", 723125, r"Micron"),
    Stock(
        "V",
        "Visa",
        "finance",
        1403161,
        # Not the visa in a passport, nor a gift card.
        r"Visa Inc|Visa['’]s|Visa,? (?:and|&) Master[Cc]ard|(?<=Mastercard and )Visa"
        r"|Visa(?= (?:to (?:buy|acquire|pay)|buys|acquires|agrees|reports|posts|beats|settles|sues"
        r"|sued|earnings|profit|revenue|CEO)\b)",
    ),
    Stock(
        "JPM",
        "JPMorgan Chase",
        "finance",
        19617,
        # Not its analysts' opinions about others, nor its healthcare conference.
        r"(?:JP ?Morgan(?: Chase)?|J\.P\. Morgan|JPM)(?! (?:sees|says|stays|expects"
        r"|cuts its|raises its|forecasts?|recommends|upgrades|downgrades|\d{4}"
        r"|(?:Annual )?Healthcare)\b)",
        "finance",
    ),
    Stock("XOM", "ExxonMobil", "energy", 2115436, r"Exxon ?Mobil|Exxon|XOM", "noProfitLine"),
    Stock(
        "JNJ",
        "Johnson & Johnson",
        "health",
        200406,
        r"Johnson (?:&|and) Johnson|J&J|JNJ",
        "noProfitLine",
    ),
    Stock("MA", "Mastercard", "finance", 1141391, r"Master[Cc]ard"),
    # Others that beginners follow.
    Stock("IONQ", "IonQ", "quantum", 1824920, r"IonQ|IONQ"),
    Stock(
        "INTC",
        "Intel",
        "semis",
        50863,
        # Not spies.
        r"(?<!US )(?<!U\.S\. )(?<!House )(?<!Senate )"
        r"Intel(?! (?:[Cc]hair|[Cc]hief|[Rr]eport|[Oo]fficials?|[Aa]genc|[Cc]ommittee|[Ss]ystems))"
        r"|INTC",
    ),
    Stock(
        "ORCL",
        "Oracle",
        "software",
        1341439,
        r"Oracle(?! (?:of|Park|Red Bull|Corporation Japan)\b)|ORCL",
    ),
    Stock("NFLX", "Netflix", "media", 1065280, r"Netflix|NFLX"),
    Stock("COST", "Costco", "retail", 909832, r"Costco"),
    Stock("RKLB", "Rocket Lab", "space", 1819994, r"Rocket Lab|RKLB"),
    Stock("HOOD", "Robinhood", "finance", 1783879, r"Robinhood", "finance"),
    Stock("COIN", "Coinbase", "finance", 1679788, r"Coinbase"),
    Stock(
        "DIS",
        "Disney",
        "media",
        1744489,
        r"Disney(?! (?:World|[Pp]ins?|[Pp]rincess|[Cc]ruise|[Aa]dults?)\b)",
    ),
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
