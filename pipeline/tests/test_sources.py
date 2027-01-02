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
from ant_pipeline.numbers import yearly_change
from ant_pipeline.sources import Article, RateRange, SourceError, StressDay
from ant_pipeline.sources.gdelt import Gdelt, tidy
from ant_pipeline.sources.official import Official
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


def bls(value: str = "324.122", status: str = "REQUEST_SUCCEEDED") -> dict[str, Any]:
    data = [
        {"year": "2025", "period": "M13", "value": "1"},
        {"year": "2025", "period": "M11", "value": value},
        {"year": "2025", "period": "M10", "value": "-"},  # the government was closed
        {"year": "2025", "period": "M09", "value": "324.8"},
    ]
    return {
        "status": status,
        "message": ["key secret"],
        "Results": {"series": [{"seriesID": "A", "data": data}]},
    }


def official(*answers: Any, key: str | None = None) -> tuple[Official, Fake]:
    f = Fake(*answers)
    return Official(key, f.client, f.waits.append), f


def text(body: str) -> httpx.Response:
    return httpx.Response(200, text=body)


def test_bls_skips_months_that_were_never_published_and_hides_the_key() -> None:
    source, f = official(bls(), bls(), bls(status="REQUEST_NOT_PROCESSED"), bls("x"), key="secret")
    assert source.monthly(["A"], 2024, 2026) == {
        "A": [(date(2025, 9, 1), 324.8), (date(2025, 11, 1), 324.122)]
    }
    assert json.loads(f.asked[0].content)["seriesid"] == ["A"]
    with pytest.raises(SourceError, match="missing"):
        source.monthly(["A", "B"], 2024, 2026)
    for _ in range(2):
        with pytest.raises(SourceError) as e:
            source.monthly(["A"], 2024, 2026)
        assert "secret" not in str(e.value)


def test_fed_range() -> None:
    day = {"effectiveDate": "2026-12-24", "targetRateFrom": 3.5, "targetRateTo": 3.75}
    source, _ = official(
        {"refRates": [day, {**day, "effectiveDate": "2026-12-23"}]}, {"refRates": []}
    )
    start, end = date(2026, 1, 1), date(2026, 12, 28)
    assert source.fed_range(start, end)[-1] == RateRange(date(2026, 12, 24), 3.5, 3.75)
    with pytest.raises(SourceError):
        source.fed_range(start, end)


def test_ten_year_looks_back_a_year_in_early_january() -> None:
    new = 'Date,"3 Mo","10 Yr"\n01/04/2027,3.6,4.15\n'
    old = 'Date,"3 Mo","10 Yr"\n12/31/2026,3.6,4.12\n12/30/2026,3.6,4.10\n'
    source, f = official(text(new), text(old), text("<html>"), text("<html>"))
    assert source.ten_year(date(2027, 1, 5))[-2:] == [
        (date(2026, 12, 31), 4.12),
        (date(2027, 1, 4), 4.15),
    ]
    assert "/2026/" in str(f.asked[1].url)
    with pytest.raises(SourceError):
        source.ten_year(date(2027, 1, 5))


def test_ten_year_before_the_new_years_file_exists() -> None:
    old = text('Date,"3 Mo","10 Yr"\n12/31/2026,3.6,4.12\n12/30/2026,3.6,4.10\n')
    gone = httpx.Response(404)
    source, _ = official(gone, old, gone, gone, gone)
    assert source.ten_year(date(2027, 1, 1))[-1] == (date(2026, 12, 31), 4.12)
    with pytest.raises(SourceError, match="404"):  # last year's file must exist
        source.ten_year(date(2027, 1, 1))
    with pytest.raises(SourceError, match="404"):  # later in the year it is a real problem
        source.ten_year(date(2027, 2, 1))


def test_won_per_dollar_skips_holidays() -> None:
    def row(day: str, rate: str) -> str:
        return f'<tr><th id="r1">{day}</th>\n<td headers="a r1">  {rate}</td></tr>'

    page = row("23-DEC-26", "1455.4000") + row("24-DEC-26", "1456.1") + row("25-DEC-26", "ND")
    source, _ = official(text(page), text("moved"))
    assert source.won_per_dollar() == [(date(2026, 12, 23), 1455.4), (date(2026, 12, 24), 1456.1)]
    with pytest.raises(SourceError):
        source.won_per_dollar()


def test_stress() -> None:
    head = (
        "Date,OFR FSI,Credit,Equity valuation,Safe assets,Funding,Volatility,"
        "United States,Other advanced economies,Emerging markets\n"
    )
    row = "2026-12-24,-1.5,-0.5,-0.4,-0.1,-0.2,-0.3,-1,-0.3,-0.2\n"
    source, _ = official(text(head + row), text(head + row + row), text("<html>"))
    parts = {"credit": -0.5, "stocks": -0.4, "safeAssets": -0.1, "funding": -0.2, "swings": -0.3}
    assert source.stress() == [StressDay(date(2026, 12, 24), -1.5, parts)]
    for _ in range(2):
        with pytest.raises(SourceError):
            source.stress()


def test_a_month_that_was_never_published_is_not_compared() -> None:
    levels = [(date(2025, 9, 1), 100.0), (date(2025, 11, 1), 101.0), (date(2026, 9, 1), 102.7)]
    levels += [(date(2026, 10, 1), 103.0), (date(2026, 11, 1), 103.8)]
    assert yearly_change(levels, date(2026, 11, 1)) == 2.8
    assert yearly_change(levels, date(2026, 10, 1)) is None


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
    assert news_score("Fed cuts rates again") > news_score("The economy in one chart") > 0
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
