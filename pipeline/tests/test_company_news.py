"""Titles here are real ones from GDELT's files, July to December 2026."""

from datetime import UTC, datetime, timedelta

import pytest

from ant_pipeline.company_news import company_news, worth
from ant_pipeline.coverage import STOCKS
from ant_pipeline.sources import Article

NOW = datetime(2026, 12, 28, 20, tzinfo=UTC)
STOCK = {s.ticker: s for s in STOCKS}


def article(title: str, source: str = "CNBC", hours_ago: int = 0) -> Article:
    return Article(title, source, f"https://x.com/{title}", NOW - timedelta(hours=hours_ago))


@pytest.mark.parametrize(
    ("ticker", "title"),
    [
        ("AMZN", "Why 'AI slop' always looks the same, according to a former Amazon scientist"),
        ("AMZN", "Amazon’s Echo Show 16 is the most useful smart display I’ve tested"),
        ("AMZN", "The UK's best Boxing Day tech deals at Amazon, Argos, Currys, Very, and more"),
        ("AAPL", "Lovable, valued at $13.3 billion, lets non-coders build iPhone apps"),
        ("AAPL", "A cool (and free) PC game streaming app on Apple TV and Roku to try"),
        ("MSFT", "Microsoft CEO Satya Nadella isn't so sure AI will leave people better off"),
        ("PLTR", "Palantir alums hit $1.35B valuation betting on what AI coding tools miss"),
        ("PLTR", "Palantir Just Set an All-Time High. Is It a Buy for 2027?"),
        ("AVGO", "Is Broadcom Stock a Buy Right Now?"),
        ("TSLA", "D4vd set to appear in court over death of teen girl found in his Tesla"),
        ("GOOGL", "Alphabet falls 10% in premarket, on course for its biggest post-earnings drop"),
        ("AMZN", "A water crisis in the Amazon tests Brazil’s reliance on hydropower"),
        ("AMD", "Mizuho Raises AMD Target, Citing Continued AI Infrastructure Growth"),
        ("META", "Meta- and Google-backed Jio Platforms to raise up to $3.2 billion in IPO"),
        ("AMD", "AMD"),
        ("V", "Visa rules for skilled workers face court challenge"),
        ("V", "Give the Gift of Dining Out with the New OpenTable Visa Gift Card"),
        ("INTC", "House Intel Chair Crawford to press Jensen Huang on Chinese espionage risks"),
        ("ORCL", "Oracle Corporation Japan H1 Profit Rises"),
        ("ORCL", "Follow the Oracle of Omaha: Warren Buffett was a big believer in homeownership"),
        ("LLY", "Parents pleading with boy over Blaina murder of Lilly Jones shown on bodycam"),
        ("BRK.B", "Berkshire coroner raises concerns about ambulance response times"),
        (
            "JPM",
            "JPMorgan sees AI bond sales hitting $450bn in 2027, with chip financing the big test",
        ),
        ("JPM", "BD to Present at the J.P. Morgan 2027 Healthcare Conference"),
    ],
)
def test_leaves_out_what_is_not_about_the_business(ticker: str, title: str) -> None:
    assert worth(article(title), STOCK[ticker]) == 0


@pytest.mark.parametrize(
    ("ticker", "title"),
    [
        ("AMZN", "Judge sides with Amazon, Uber and Instacart over New York City law"),
        ("AAPL", "Apple and OpenAI head to trial in July"),
        ("MSFT", "Microsoft cuts capex forecast on AI capacity delays"),
        ("META", "Sale of Meta smart glasses banned in Netherlands"),
        ("TSLA", "Tesla delivers its first Cybercab to a private customer"),
        ("AVGO", "Broadcom to prepay suppliers for wafers and memory through 2028"),
        ("PLTR", "Palantir, Thinking Machines Partner To Offer AI Model Training Tools"),
        ("AMD", "AMD buys robot testing startup Robotec.ai to push further into physical AI"),
        ("AMD", "AMD's record quarter: Data center business doubles, while gaming craters"),
        ("JPM", "Jamie Dimon says JPMorgan's outage was its own mistake"),
        (
            "INTC",
            "Intel says Intel 3 supply, not roadmap, will set the pace of its 2027 server growth",
        ),
        ("DIS", "US FCC appeals a court ruling in Disney licence renewal dispute"),
        ("SPCX", "Four states sue OpenAI, Google, Meta and SpaceX to cap AI computing power"),
        ("SPCX", "SpaceX recovered Starship and its booster together for the first time"),
        ("ANT", "Anthropic removes Claude feature that silently scanned your devices"),
        ("MU", "Apple announces $8.5 billion deal with Micron for memory"),
        ("DIS", "Disney’s ABC renews ‘Jimmy Kimmel Live!’ for one year"),
        # Made up, for companies that had no such news on the days we looked at.
        ("V", "Visa and Mastercard settle lawsuit over card fees"),
        ("LLY", "FDA approves Eli Lilly's new weight-loss pill"),
        ("BRK.B", "Berkshire Hathaway's profit rises as insurance recovers"),
    ],
)
def test_keeps_what_matters_to_a_holder(ticker: str, title: str) -> None:
    assert worth(article(title), STOCK[ticker]) > 0


def test_a_press_release_counts_only_for_its_sender() -> None:
    other = "Korean Smart Bathroom Brand VOHEN Signs Supply Deal With Amazon, Reports Record Sales"
    own = "Broadcom Inc. Announces Fourth Quarter and Fiscal Year 2026 Financial Results"
    assert worth(article(other, "PR Newswire"), STOCK["AMZN"]) == 0
    assert worth(article(own, "PR Newswire"), STOCK["AVGO"]) > 0


def test_a_story_is_shown_once_and_the_most_reported_one_leads() -> None:
    found = company_news(
        [
            article(
                "Nvidia expands Singapore office as it shifts to hardware leasing", "DIGITIMES"
            ),
            article("Nvidia files delayed 10-Q report after missing deadline", "CNBC", 1),
            article("Nvidia's delayed 10-Q report confirms SEC probe", "Business Insider", 2),
        ],
        STOCK["NVDA"],
    )
    assert [h.id for h in found] == ["h1", "h2"]
    assert "10-Q" in found[0].title
    assert "Singapore" in found[1].title


def test_no_clear_news_is_an_answer() -> None:
    assert company_news([article("Amazon Leads 8 To Best Stock Screens")], STOCK["AMZN"]) == []
