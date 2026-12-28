"""Company filings from the SEC (EDGAR): free, official, and written by the company itself.

    SEC_USER_AGENT="Ant Investor you@example.com" python -m ant_pipeline.sec

publishes the latest filings of each covered stock as `stockFilings`. What a filing is about
comes from its form and item numbers, which the site explains with fixed texts, so no AI is
involved. `filing_headlines` offers the same filings to the AI writer as official evidence.
"""

from __future__ import annotations

import logging
import os
import sys
import time
from collections.abc import Sequence
from datetime import datetime
from typing import Literal, get_args

import httpx
from pydantic import BaseModel, ConfigDict

from .content_models import Filing
from .fact_check import Headline
from .store import Store, SupabaseStore, publish

log = logging.getLogger(__name__)

CIKS = {
    "TSLA": 1318605,
    "NVDA": 1045810,
    "AAPL": 320193,
    "MSFT": 789019,
    "AMZN": 1018724,
    "META": 1326801,
    "GOOGL": 1652044,
    "AVGO": 1730168,
    "PLTR": 1321655,
    "AMD": 2488,
}
"""The SEC's number for each covered stock. `fetch_filings` checks it against the answer."""

KEEP = 8
PAUSE_SECONDS = 0.2
"""The SEC allows 10 requests per second."""

Form = Literal["8-K", "10-K", "10-Q", "DEF 14A"]
FORMS: tuple[Form, ...] = get_args(Form)
EXHIBITS_ONLY = "9.01"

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


class SecError(Exception):
    """EDGAR's answer cannot be used."""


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


def parse_filings(ticker: str, cik: int, body: bytes) -> list[Filing]:
    try:
        data = _Submissions.model_validate_json(body)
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
        raise SecError(f"{ticker}: unexpected answer from the SEC") from e
    # A wrong CIK would show another company's news under this stock.
    if ticker not in data.tickers:
        raise SecError(f"{ticker}: CIK {cik} belongs to {data.tickers}")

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


def fetch_filings(client: httpx.Client, ticker: str) -> list[Filing]:
    """`client` must send the User-Agent the SEC asks for: a name and a contact address."""
    cik = CIKS[ticker]
    try:
        res = client.get(f"https://data.sec.gov/submissions/CIK{cik:010d}.json")
        res.raise_for_status()
    except httpx.HTTPError as e:
        raise SecError(f"{ticker}: {type(e).__name__}") from e
    return parse_filings(ticker, cik, res.content)


def filing_headlines(
    company: str, filings: Sequence[Filing], after: datetime, until: datetime, first_id: int = 1
) -> list[Headline]:
    """Filings made between two closes, as official evidence for that day's explanation."""
    headlines: list[Headline] = []
    for f in filings:
        if not after < f.filed_at <= until:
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


def publish_filings(store: Store, client: httpx.Client, pause: float = PAUSE_SECONDS) -> list[str]:
    """Update every covered stock. Returns what went wrong; a failed stock keeps its old list."""
    problems = []
    for ticker in CIKS:
        try:
            filings = fetch_filings(client, ticker)
        except SecError as e:
            log.error("%s", e)
            problems.append(str(e))
        else:
            publish(store, "stockFilings", filings, item=ticker)
        time.sleep(pause)
    return problems


def main() -> int:
    logging.basicConfig(level=logging.INFO)
    agent = os.environ.get("SEC_USER_AGENT", "")
    if "@" not in agent:
        sys.exit('SEC_USER_AGENT must be a name and a contact email, such as "Ant Investor a@b.c"')
    store = SupabaseStore(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SECRET_KEY"])
    with httpx.Client(headers={"User-Agent": agent}, timeout=30) as client:
        return 1 if publish_filings(store, client) else 0


if __name__ == "__main__":
    sys.exit(main())
