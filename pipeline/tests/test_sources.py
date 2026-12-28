"""What we ask the data providers and how we read their answers, without any network."""

import gzip
import json
from collections.abc import Callable
from datetime import UTC, date, datetime
from typing import Any

import httpx
import pytest

from ant_pipeline.coverage import NEWS_SITES, STOCKS, is_us_economy
from ant_pipeline.headlines import choose, news_score
from ant_pipeline.sources import Article, SourceError
from ant_pipeline.sources.fred import Fred
from ant_pipeline.sources.gdelt import Gdelt, tidy
from ant_pipeline.sources.twelve_data import TwelveData


class Fake:
    """Answers in order and remembers what was asked and how long we waited."""

    def __init__(self, *answers: Any) -> None:
        self.answers = list(answers)
        self.asked: list[httpx.Request] = []
        self.waits: list[float] = []
        self.client = httpx.Client(transport=httpx.MockTransport(self._handle))

    def _handle(self, request: httpx.Request) -> httpx.Response:
        self.asked.append(request)
        answer = self.answers.pop(0)
        if isinstance(answer, httpx.Response):
            return answer
        return httpx.Response(200, json=answer)


def value(day: str, close: str = "10") -> dict[str, str]:
    return {"datetime": day, "open": "9", "high": "11", "low": "8", "close": close, "volume": "5"}


OK = {"status": "ok", "values": [value("2026-12-23"), value("2026-12-24", "10.5")]}


def test_twelve_data() -> None:
    f = Fake(OK, OK)
    source = TwelveData("secret", client=f.client, sleep=f.waits.append)
    bars = source.daily("TSLA", 800)
    assert (bars[-1].time, bars[-1].close, bars[-1].volume) == (date(2026, 12, 24), 10.5, 5)
    assert f.asked[0].headers["Authorization"] == "apikey secret"
    assert "secret" not in str(f.asked[0].url)
    assert f.asked[0].url.params["adjust"] == "splits"
    source.daily("NVDA", 800)
    assert f.waits == [8.0]  # at most 8 a minute on the free plan


def test_twelve_data_waits_out_the_rate_limit() -> None:
    limit = {"code": 429, "message": "...", "status": "error"}
    f = Fake(limit, httpx.Response(429), OK)
    assert TwelveData("k", client=f.client, sleep=f.waits.append).daily("TSLA", 9)
    assert f.waits == [61, 122]


@pytest.mark.parametrize(
    "answer",
    [
        {"code": 401, "status": "error", "message": "bad key secret"},
        {"status": "ok", "values": []},
        {"status": "ok", "values": [value("2026-12-24"), value("2026-12-23")]},
        {"status": "ok", "values": [{"datetime": "2026-12-24"}]},
        [],
        httpx.Response(403),
    ],
)
def test_twelve_data_bad_answers(answer: Any) -> None:
    f = Fake(answer)
    with pytest.raises(SourceError) as e:
        TwelveData("secret", client=f.client, sleep=f.waits.append).daily("TSLA", 9)
    assert "secret" not in str(e.value)


def test_fred_skips_empty_days_and_hides_the_key() -> None:
    observations = [
        {"date": "2026-12-23", "value": "4.10"},
        {"date": "2026-12-24", "value": "4.12"},
        {"date": "2026-12-25", "value": "."},
    ]
    f = Fake({"observations": observations}, *[httpx.Response(500)] * 3)
    fred = Fred("secret", f.client, f.waits.append)
    assert fred.series("DGS10", date(2026, 1, 1))[-1] == (date(2026, 12, 24), 4.12)
    with pytest.raises(SourceError) as e:
        fred.series("DGS10", date(2026, 1, 1))
    assert "secret" not in str(e.value)


def test_fred_next_release() -> None:
    days = [{"release_id": 10, "date": d} for d in ("2027-02-10", "2027-01-13", "2026-12-10")]
    f = Fake({"release_dates": days})
    assert Fred("k", f.client).next_release(10, date(2026, 12, 28)) == date(2027, 1, 13)


START, END = datetime(2026, 12, 24, 21, tzinfo=UTC), datetime(2026, 12, 28, 21, tzinfo=UTC)


def article(**changes: str) -> dict[str, str]:
    return {
        "title": "Tesla shares fall 5 % after recall",
        "domain": "www.reuters.com",
        "url": "https://www.reuters.com/a",
        "date": "2026-12-28T15:00:00.000Z",
        "lang": "en",
        **changes,
    }


def gdelt(file: Any, missing: Callable[[str], bool] = lambda _: False) -> Gdelt:
    """Serves the same file for every quarter of an hour, like GDELT does."""

    def answer(request: httpx.Request) -> httpx.Response:
        minute = request.url.path.rsplit("/", 1)[-1][:12]
        if minute[-2:] not in ("00", "15", "30", "45") or missing(minute):
            return httpx.Response(404)
        return file if isinstance(file, httpx.Response) else httpx.Response(200, content=file)

    client = httpx.Client(transport=httpx.MockTransport(answer))
    return Gdelt(NEWS_SITES, client, lambda _: None, lambda: datetime(2026, 12, 28, 22, tzinfo=UTC))


def packed(*articles: dict[str, str]) -> bytes:
    return gzip.compress(b"\n".join([b"not json", *(json.dumps(a).encode() for a in articles)]))


def test_gdelt_keeps_known_sites_and_the_right_hours() -> None:
    file = packed(
        article(),
        article(domain="money.cnn.com", url="https://c.com/2", date="2026-12-28T16:00:00.000Z"),
        article(domain="spam.example"),
        article(domain="notreuters.com"),
        article(lang="de"),
        article(url="https://r.com/late", date="2026-12-28T21:30:00.000Z"),  # after the close
        article(url="https://r.com/old", date="2026-12-20T12:00:00.000Z"),
        article(url="javascript:alert(1)"),
    )
    found = gdelt(file).articles(START, END)
    assert [(a.title, a.source) for a in found] == [
        ("Tesla shares fall 5% after recall", "CNN"),
        ("Tesla shares fall 5% after recall", "Reuters"),
    ]


def test_gdelt_problems_never_look_like_no_news() -> None:
    assert gdelt(packed()).articles(START, END) == []
    with pytest.raises(SourceError, match="hours are missing"):
        gdelt(packed(), missing=lambda m: m >= "202612270000").articles(START, END)
    for bad in (httpx.Response(503), httpx.Response(200, content=b"<html>")):
        with pytest.raises(SourceError, match="4 tries"):
            gdelt(bad).articles(START, END)


def test_tidy() -> None:
    assert tidy("Tesla ' s sales , up $ 5 . | Reuters") == "Tesla's sales, up $5"


def test_headlines_are_about_the_company_and_each_story_once() -> None:
    def a(title: str) -> Article:
        return Article(title, "Reuters", "https://r.com", END)

    apple = next(s for s in STOCKS if s.ticker == "AAPL")
    chosen = choose(
        [
            a("Apple cuts iPhone price in China"),
            a("Apple cuts iPhone prices in China"),
            a("Pineapple growers see record year"),
            a("Best phones of the year"),
            a("Regulator opens a case against Apple"),
        ],
        apple.is_subject_of,
    )
    assert [(h.id, h.title) for h in chosen] == [
        ("h1", "Apple cuts iPhone price in China"),
        ("h2", "Regulator opens a case against Apple"),
    ]


@pytest.mark.parametrize(
    "title",
    [
        "The best iPhone cases you can get",
        "Is Apple a Buy? Wall Street Raises Its Forecast",
        "3 stocks to buy after Apple's earnings",
        "AAPL INVESTOR ALERT: law firm reminds Apple investors of the deadline",
        "Apple stock will soar after earnings, analyst says",
    ],
)
def test_headlines_that_explain_nothing_or_give_advice_are_left_out(title: str) -> None:
    assert choose([Article(title, "Reuters", "https://r.com", END)], lambda _: True) == []


def test_news_in_general_leaves_out_junk_and_pure_price_talk() -> None:
    assert news_score("Apple reports record quarterly sales") > news_score(
        "Apple's new iPhone, tried"
    )
    assert news_score("Apple's new iPhone, tried") > 0
    assert news_score("Apple stock hits another high") == 0
    assert news_score("3 stocks to buy now") == 0
    assert news_score("I've spent years testing iPhone cases. These are the 8 best") == 0
    assert news_score("Why Nvidia could be headed for new lows") == 0
    assert news_score("Mortgage rates Wednesday, Dec. 23, 2026") == 0


def test_economy_news_is_about_the_us() -> None:
    assert is_us_economy("Fed keeps rates steady as inflation cools")
    assert is_us_economy("US tariffs on China take effect")
    assert not is_us_economy("UK inflation falls to 3%")
    assert not is_us_economy("Tesla opens a new factory")


def test_the_most_telling_headline_comes_first() -> None:
    titles = ["Apple opens a store, sales start", "Apple shares fall after weak iPhone forecast"]
    found = choose([Article(t, "R", "https://r.com", END) for t in titles], lambda _: True)
    assert found[0].title == titles[1]
