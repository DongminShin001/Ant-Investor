"""A company's own numbers from its quarterly and yearly reports, as filed with the SEC.

The SEC publishes every number in a report with the name the company gave it. Companies use
different names for the same thing, so each number is looked for under a few names. A number that
cannot be found for certain is an error, never a guess: the site then keeps the last good report.
"""

from __future__ import annotations

from collections.abc import Callable, Mapping
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any

from pydantic import BaseModel, ConfigDict

from ..content_models import CompanyReport
from . import SourceError

FORMS = {"10-K": "10-K", "10-K/A": "10-K", "10-Q": "10-Q", "10-Q/A": "10-Q"}
MAX_AGE = timedelta(days=200)
"""A quarter is followed by the next report within about 135 days. Older means we missed one."""
COMPARED = timedelta(days=3 * 365)
"""Whether two names for sales mean the same is judged on these years, not on older reports."""
SAFE_WITHOUT_DEBT_LINE = 0.5
"""See `_owed`."""

ALL_REVENUE = "Revenues"
CONTRACT_REVENUE = "RevenueFromContractWithCustomerExcludingAssessedTax"
"""Leaves out income such as leasing, so it only stands in when it is the same as the total."""
OPERATING_INCOME = "OperatingIncomeLoss"

Period = tuple[date | None, date]
"""First and last day. Amounts on one day, such as debt, have no first day."""


class _Fact(BaseModel):
    model_config = ConfigDict(extra="ignore")
    start: date | None = None
    end: date
    val: int
    accn: str
    form: str
    filed: date


@dataclass(frozen=True)
class _Facts:
    """Every number of one company by name and period, as last reported."""

    names: Mapping[str, Any]

    def rows(self, name: str) -> list[_Fact]:
        listed = self.names.get(name, {}).get("units", {}).get("USD", [])
        found = [_Fact.model_validate(f) for f in listed if f["form"] in FORMS]
        return sorted(found, key=lambda f: f.filed)

    def values(self, name: str) -> dict[Period, int]:
        return {(f.start, f.end): f.val for f in self.rows(name)}

    def on(self, day: date) -> Callable[[str], int | None]:
        return lambda name: self.values(name).get((None, day))


def _is_year(period: Period) -> bool:
    start, end = period
    return start is not None and 350 <= (end - start).days <= 380


def _twelve_months(values: Mapping[Period, int], end: date) -> int | None:
    """The last 12 months: a full year as reported, or this year so far, plus last year, minus the
    same months of last year. Companies never report their fourth quarter alone."""
    ending = [p for p in values if p[1] == end]
    year = next((p for p in ending if _is_year(p)), None)
    if year:
        return values[year]
    starts = [p[0] for p in ending if p[0]]
    if not starts:
        return None
    start = min(starts)
    last_year = next((p for p in values if p[1] == start - timedelta(days=1) and _is_year(p)), None)
    if last_year is None:
        return None
    same_months = next(
        (
            p
            for p in values
            if last_year[0]
            and p[0] == last_year[0]
            and not _is_year(p)
            and abs((p[1] - last_year[0]).days - (end - start).days) <= 10
        ),
        None,
    )
    if same_months is None:
        return None
    return values[(start, end)] + values[last_year] - values[same_months]


def _year_before(values: Mapping[Period, int], end: date) -> date | None:
    """The same quarter's end a year earlier. Some companies end quarters on a weekday."""
    ends = {e for _, e in values if abs((end - e).days - 364) <= 10}
    return min(ends, key=lambda e: abs((end - e).days - 364), default=None)


def _revenue(facts: _Facts, end: date) -> tuple[int, int] | None:
    """Sales of the last 12 months and of the 12 months before, counted the same way."""
    total, contracts = facts.values(ALL_REVENUE), facts.values(CONTRACT_REVENUE)
    recent = end - COMPARED
    both = {p for p in total.keys() & contracts.keys() if p[1] > recent}
    if any(total[p] != contracts[p] for p in both):
        values = total
    elif both:
        values = {**contracts, **total}  # some companies change the name between reports
    else:
        values = total if any(e == end for _, e in total) else contracts
    before = _year_before(values, end)
    now = _twelve_months(values, end)
    earlier = _twelve_months(values, before) if before else None
    return (now, earlier) if now and earlier else None


def _debt(on: Callable[[str], int | None]) -> int | None:
    """Loans and bonds, short and long. None when the report has no such line."""
    short = on("ShortTermBorrowings")
    if short is None:
        short = on("CommercialPaper") or 0
    all_short = on("DebtCurrent")  # includes the part of long loans due within a year
    later, total = on("LongTermDebtNoncurrent"), on("LongTermDebt")
    if later is None and total is None:
        # Oracle calls its bonds and loans notes.
        later, notes_due = on("LongTermNotesAndLoans"), on("NotesPayableCurrent")
        if later is not None and all_short is None and notes_due is not None:
            return later + notes_due + short
    if later is None and total is None:
        # Some companies count long equipment leases in, which are loans in all but name.
        later = on("LongTermDebtAndCapitalLeaseObligations")
        due = on("LongTermDebtAndCapitalLeaseObligationsCurrent")
        if later is None or (due is None and all_short is None):
            return None
        return later + (due or 0) + short if all_short is None else later + all_short
    if later is None:
        assert total is not None
        return total + (short if all_short is None else all_short)
    if all_short is not None:
        return later + all_short
    due = on("LongTermDebtCurrent")
    if due is None:
        due = max((total or later) - later, 0)
    return later + due + short


def _owed(on: Callable[[str], int | None], equity: int) -> tuple[int, bool] | None:
    """What the company owes, and whether that is everything instead of only loans.

    A report without a line for debt may mean no debt, or a name we do not know. Everything the
    company owes is then used, but only if even that is small: the real debt cannot be more.
    """
    debt = _debt(on)
    if debt is not None:
        return debt, False
    everything = on("Liabilities")
    if everything is None or everything > SAFE_WITHOUT_DEBT_LINE * equity:
        return None
    return everything, True


def parse_report(ticker: str, cik: int, body: Any, today: date) -> CompanyReport:
    try:
        if int(body["cik"]) != cik:
            raise SourceError(f"{ticker}: the SEC sent the numbers of another company")
        facts = _Facts(body["facts"]["us-gaap"])
        profits = [f for f in facts.rows(OPERATING_INCOME) if f.start]
        if not profits:
            raise SourceError(f"{ticker}: no operating income in its SEC reports")
        end = max(f.end for f in profits)
        if today - end > MAX_AGE:
            raise SourceError(f"{ticker}: its newest SEC report is about {end}")
        first = next(f for f in profits if f.end == end)  # not a later correction
        profit = _twelve_months({(f.start, f.end): f.val for f in profits}, end)
        revenue = _revenue(facts, end)
        on = facts.on(end)
        equity = on("StockholdersEquity") or on(
            "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest"
        )
        owed = _owed(on, equity) if equity and equity > 0 else None
    except (KeyError, TypeError, ValueError, AttributeError) as e:
        raise SourceError(f"{ticker}: unexpected numbers from the SEC") from e
    parts = {"revenue": revenue, "profit": profit, "equity": equity, "debt": owed}
    missing = [name for name, value in parts.items() if value is None]
    if revenue is None or profit is None or equity is None or owed is None:
        raise SourceError(f"{ticker}: no clear {', '.join(missing)} for {end} in its SEC report")
    folder = f"https://www.sec.gov/Archives/edgar/data/{cik}/{first.accn.replace('-', '')}"
    return CompanyReport(
        period_end=end,
        filed_at=first.filed,
        form="10-K" if FORMS[first.form] == "10-K" else "10-Q",
        url=f"{folder}/{first.accn}-index.htm",
        revenue=revenue[0],
        revenue_before=revenue[1],
        operating_income=profit,
        owed=owed[0],
        owed_is_everything=owed[1],
        equity=equity,
    )
