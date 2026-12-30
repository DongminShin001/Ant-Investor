"""Company filings and the numbers in them from the SEC (EDGAR): free, official, and written by
the company itself.

What a filing is about comes from its form and item numbers, which the site explains with fixed
texts, so no AI is involved. `filing_headlines` offers the same filings to the AI writer as
official evidence.
"""

from __future__ import annotations

from collections.abc import Sequence
from datetime import date, datetime
from typing import Any, Literal, get_args

from pydantic import BaseModel, ConfigDict

from ..content_models import CompanyReport, Filing
from ..fact_check import Headline
from . import SourceError
from .http import Getter
from .sec_facts import parse_report

KEEP = 8
PAUSE_SECONDS = 0.2
"""The SEC allows 10 requests per second."""

Form = Literal["8-K", "10-K", "10-Q", "DEF 14A"]
FORMS: tuple[Form, ...] = get_args(Form)
EXHIBITS_ONLY = "9.01"
ROUTINE_ITEMS = {"5.03", "5.05", "5.07", "5.08"}
"""Paperwork such as vote results: shown on the page, but not offered as a reason for a move."""

FORM_TITLES: dict[Form, str] = {
    "8-K": "current report",
    "10-K": "annual report",
    "10-Q": "quarterly report",
    "DEF 14A": "shareholder meeting statement",
}
ITEM_TITLES = {
    "1.01": "entry into a material agreement",
    "1.02": "end of a material agreement",
    "1.03": "bankruptcy or receivership",
    "1.05": "material cybersecurity incident",
    "2.01": "completed an acquisition or sale of assets",
    "2.02": "results of operations and financial condition",
    "2.03": "new financial obligation",
    "2.04": "event that speeds up a financial obligation",
    "2.05": "costs of exit or disposal activities",
    "2.06": "material impairment",
    "3.01": "delisting notice or transfer of listing",
    "3.02": "unregistered sale of shares",
    "3.03": "change to shareholders' rights",
    "4.01": "change of auditor",
    "4.02": "past financial statements can no longer be relied on",
    "5.01": "change in control of the company",
    "5.02": "change of directors or top executives, or their pay",
    "5.03": "change of bylaws or fiscal year",
    "5.05": "change to the code of ethics",
    "5.07": "results of a shareholder vote",
    "5.08": "shareholder director nominations",
    "7.01": "information shared under fair disclosure rules",
    "8.01": "other events",
}


class _Recent(BaseModel):
    """Parallel lists: one entry per filing, newest first."""

    model_config = ConfigDict(extra="ignore")
    accessionNumber: list[str]
    acceptanceDateTime: list[datetime]
    form: list[str]
    items: list[str]
    primaryDocument: list[str]


class _Filings(BaseModel):
    recent: _Recent


class _Submissions(BaseModel):
    model_config = ConfigDict(extra="ignore")
    tickers: list[str]
    filings: _Filings


def _known_form(form: str) -> Form | None:
    base = form.removesuffix("/A")  # an amended filing is about the same thing
    return next((f for f in FORMS if f == base), None)


def parse_filings(ticker: str, cik: int, body: Any) -> list[Filing]:
    try:
        data = _Submissions.model_validate(body)
        r = data.filings.recent
        rows = list(
            zip(
                r.accessionNumber,
                r.acceptanceDateTime,
                r.form,
                r.items,
                r.primaryDocument,
                strict=True,
            )
        )
    except ValueError as e:
        raise SourceError(f"{ticker}: unexpected answer from the SEC") from e
    # A wrong CIK would show another company's news under this stock.
    if ticker.replace(".", "-") not in data.tickers:  # the SEC writes BRK-B
        raise SourceError(f"{ticker}: CIK {cik} belongs to {data.tickers}")

    found: list[Filing] = []
    for accession, accepted, raw_form, raw_items, document in rows:
        form = _known_form(raw_form)
        if form is None:
            continue
        items = [i.strip() for i in raw_items.split(",") if i.strip()] if form == "8-K" else []
        folder = f"https://www.sec.gov/Archives/edgar/data/{cik}/{accession.replace('-', '')}"
        found.append(
            Filing(
                form=form,
                items=[i for i in items if i != EXHIBITS_ONLY],
                filed_at=accepted,
                url=f"{folder}/{document}" if document else f"{folder}/",
            )
        )
        if len(found) == KEEP:
            break
    return found


class Sec:
    def __init__(self, user_agent: str, getter: Getter | None = None) -> None:
        """`user_agent` is what the SEC asks for: a name and a contact email."""
        self._headers = {"User-Agent": user_agent}
        self._get = getter or Getter("SEC", seconds_between=PAUSE_SECONDS)

    def latest(self, ticker: str, cik: int) -> list[Filing]:
        url = f"https://data.sec.gov/submissions/CIK{cik:010d}.json"
        return parse_filings(ticker, cik, self._get.json(url, {}, self._headers))

    def report(self, ticker: str, cik: int, today: date) -> CompanyReport:
        url = f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik:010d}.json"
        return parse_report(ticker, cik, self._get.json(url, {}, self._headers), today)


def _is_routine(f: Filing) -> bool:
    return f.form == "DEF 14A" or (bool(f.items) and ROUTINE_ITEMS.issuperset(f.items))


def filing_headlines(
    company: str, filings: Sequence[Filing], after: datetime, until: datetime, first_id: int = 1
) -> list[Headline]:
    """Filings made between two closes, as official evidence for that day's explanation."""
    headlines: list[Headline] = []
    for f in filings:
        if not after < f.filed_at <= until or _is_routine(f):
            continue
        about = "; ".join(ITEM_TITLES[i] for i in f.items if i in ITEM_TITLES)
        headlines.append(
            Headline(
                id=f"h{first_id + len(headlines)}",
                title=f"{company} filed a {FORM_TITLES[f.form]} ({f.form})"
                + (f": {about}" if about else ""),
                source="SEC filing",
                url=f.url,
                published_at=f.filed_at,
                official=True,
            )
        )
    return headlines
