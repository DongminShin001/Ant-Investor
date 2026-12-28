"""What we ask the data providers and how we read their answers, without any network."""

from datetime import UTC, date, datetime
from typing import Any

import httpx
import pytest

from ant_pipeline.coverage import NEWS_SITES, STOCKS
from ant_pipeline.headlines import choose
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
        "seendate": "20261228T150000Z",
        **changes,
    }


def test_gdelt_keeps_known_sites_and_the_right_hours() -> None:
    f = Fake(
        {
            "articles": [
                article(),
                article(domain="spam.example"),
                article(seendate="20261228T213000Z"),  # after the close
                article(url="javascript:alert(1)"),
            ]
        }
    )
    found = Gdelt(NEWS_SITES, f.client).search('"tesla"', START, END)
    assert [(a.title, a.source) for a in found] == [
        ("Tesla shares fall 5% after recall", "Reuters")
    ]
    assert f.asked[0].url.params["startdatetime"] == "20261224210000"


def test_gdelt_nothing_found_and_error_text() -> None:
    f = Fake({}, *[httpx.Response(200, text="Please limit requests")] * 7)
    gdelt = Gdelt(NEWS_SITES, f.client, f.waits.append)
    assert gdelt.search("x", START, END) == []
    with pytest.raises(SourceError):
        gdelt.search("x", START, END)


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
