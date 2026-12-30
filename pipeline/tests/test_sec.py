from datetime import UTC, datetime
from typing import Any

import httpx
import pytest

from ant_pipeline.content_models import Filing
from ant_pipeline.explain import _rows, stock_why
from ant_pipeline.fact_check import Draft, Facts
from ant_pipeline.sources import SourceError
from ant_pipeline.sources.http import Getter
from ant_pipeline.sources.sec import Sec, filing_headlines, parse_filings
from ant_pipeline.store import MemoryStore

# The shape of https://data.sec.gov/submissions/CIK0001318605.json, with made-up filings.
RECENT = {
    "accessionNumber": ["0001-26-000004", "0001-26-000003", "0001-26-000002", "0001-26-000001"],
    "acceptanceDateTime": [
        "2026-12-22T21:05:00.000Z",
        "2026-12-21T12:30:00.000Z",
        "2026-12-20T12:30:00.000Z",
        "2026-10-22T20:10:00.000Z",
    ],
    "form": ["4", "8-K", "8-K/A", "10-Q"],
    "items": ["", "2.02,9.01", "9.01", ""],
    "primaryDocument": ["form4.xml", "tsla-8k.htm", "", "tsla-10q.htm"],
    "filingDate": ["2026-12-22", "2026-12-21", "2026-12-20", "2026-10-22"],
}


def body(ticker: str = "TSLA", **changes: object) -> dict[str, Any]:
    recent = {**RECENT, **changes}
    return {"tickers": [ticker], "name": "X", "filings": {"recent": recent}}


def test_keeps_the_forms_we_can_explain() -> None:
    first, amended, quarter = parse_filings("TSLA", 1318605, body())
    assert (first.form, first.items) == ("8-K", ["2.02"])
    assert first.url == "https://www.sec.gov/Archives/edgar/data/1318605/000126000003/tsla-8k.htm"
    assert (amended.form, amended.items) == ("8-K", [])
    assert (quarter.form, quarter.items) == ("10-Q", [])


def test_a_share_class_is_written_the_way_the_sec_does() -> None:
    assert parse_filings("BRK.B", 1067983, body("BRK-B"))


def test_another_companys_filings_are_refused() -> None:
    with pytest.raises(SourceError, match="belongs to"):
        parse_filings("TSLA", 1, body("AAPL"))


@pytest.mark.parametrize("bad", [[], {}, body(form=["8-K"])])
def test_unexpected_answers_are_refused(bad: Any) -> None:
    with pytest.raises(SourceError, match="unexpected"):
        parse_filings("TSLA", 1, bad)


def test_asks_the_way_the_sec_wants() -> None:
    def answer(request: httpx.Request) -> httpx.Response:
        assert request.url == "https://data.sec.gov/submissions/CIK0001318605.json"
        assert request.headers["User-Agent"] == "Site site@example.com"
        return httpx.Response(200, json=body())

    client = httpx.Client(transport=httpx.MockTransport(answer))
    sec = Sec("Site site@example.com", Getter("SEC", client=client))
    assert len(sec.latest("TSLA", 1318605)) == 3


def test_routine_paperwork_is_not_a_reason() -> None:
    day = datetime(2026, 12, 1, tzinfo=UTC), datetime(2026, 12, 31, tzinfo=UTC)
    votes, mixed = (
        parse_filings("TSLA", 1, body(items=["", i, "", ""]))[:1] for i in ("5.07", "5.02,5.07")
    )
    assert filing_headlines("Tesla", votes, *day) == []
    assert len(filing_headlines("Tesla", mixed, *day)) == 1


def test_a_filing_makes_the_explanation_official() -> None:
    filings = parse_filings("TSLA", 1318605, body())
    window = datetime(2026, 12, 20, 21, tzinfo=UTC), datetime(2026, 12, 21, 21, tzinfo=UTC)
    (h,) = filing_headlines("Tesla", filings, *window, first_id=2)
    assert h.id == "h2" and h.official
    assert "results of operations" in h.title

    news = h.model_copy(update={"id": "h1", "official": False, "source": "Example News"})
    draft = Draft.model_validate(
        {
            "id": "stockWhy:TSLA",
            "headline_ids": ["h1", "h2"],
            "texts": [
                {"lang": lang, "field": f, "text": "x"}
                for lang in ("en", "ko")
                for f in ("easy", "advanced")
            ],
        }
    )
    request = stock_why("TSLA", window[1].date(), Facts(subject="Tesla", headlines=[news, h]))
    for row in _rows(MemoryStore(), request, draft):
        assert row.value[0]["basis"] == "official"
        assert row.value[0]["headlineSource"]["name"] == "SEC filing"


def test_links_only_go_to_the_sec() -> None:
    with pytest.raises(ValueError, match="url"):
        Filing(form="8-K", items=[], filed_at=datetime.now(UTC), url="https://sec.gov.evil.com/x")
