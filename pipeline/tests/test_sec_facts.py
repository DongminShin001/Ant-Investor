"""Reading a company's own numbers. The amounts are made up; the shapes are the SEC's."""

import json
from datetime import date
from pathlib import Path
from typing import Any

import httpx
import pytest

from ant_pipeline.content_models import CompanyReport
from ant_pipeline.signals import health
from ant_pipeline.sources import SourceError
from ant_pipeline.sources.http import Getter
from ant_pipeline.sources.sec import Sec
from ant_pipeline.sources.sec_facts import parse_report

TODAY = date(2026, 12, 28)
SAMPLE = json.loads((Path(__file__).parent / "fixtures/sample_content.json").read_text("utf-8"))

YEARS = {  # first day, last day, form, day filed
    "9m24": ("2024-01-01", "2024-09-30", "10-Q", "2024-10-25"),
    "fy24": ("2024-01-01", "2024-12-31", "10-K", "2025-02-01"),
    "9m25": ("2025-01-01", "2025-09-30", "10-Q", "2025-10-25"),
    "fy25": ("2025-01-01", "2025-12-31", "10-K", "2026-02-01"),
    "9m26": ("2026-01-01", "2026-09-30", "10-Q", "2026-10-25"),
    "q3": ("2026-07-01", "2026-09-30", "10-Q", "2026-10-25"),
}


def flow(**amounts: int) -> list[dict[str, Any]]:
    """Money over a period, such as sales."""
    rows = []
    for name, value in amounts.items():
        start, end, form, filed = YEARS[name]
        rows.append(fact(value, end, form, filed) | {"start": start})
    return rows


def fact(
    value: int, end: str = "2026-09-30", form: str = "10-Q", filed: str = "2026-10-25"
) -> dict[str, Any]:
    accn = f"0001-{filed[2:4]}-{filed[5:7]}{filed[8:]}"
    return {"end": end, "val": value, "form": form, "filed": filed, "accn": accn, "fy": 1}


SALES = flow(**{"9m24": 60, "fy24": 80, "9m25": 70, "fy25": 100, "9m26": 90, "q3": 35})
NUMBERS: dict[str, list[dict[str, Any]]] = {
    "Revenues": SALES,
    "OperatingIncomeLoss": flow(**{"9m25": 7, "fy25": 10, "9m26": 21}),
    "StockholdersEquity": [fact(40, "2025-12-31"), fact(50)],
    "LongTermDebtNoncurrent": [fact(20)],
    "LongTermDebtCurrent": [fact(4)],
    "CommercialPaper": [fact(1)],
    "Liabilities": [fact(60)],
}


def body(**changes: Any) -> dict[str, Any]:
    names = {k: v for k, v in {**NUMBERS, **changes}.items() if v is not None}
    return {
        "cik": 1318605,
        "facts": {"us-gaap": {k: {"units": {"USD": v}} for k, v in names.items()}},
    }


def read(today: date = TODAY, **changes: Any) -> CompanyReport:
    return parse_report("TSLA", 1318605, body(**changes), today)


def test_twelve_months_are_put_together_from_reports() -> None:
    r = read()
    assert (r.revenue, r.revenue_before) == (100 + 90 - 70, 80 + 70 - 60)
    assert r.operating_income == 10 + 21 - 7
    assert (r.owed, r.owed_is_everything, r.equity) == (25, False, 50)
    assert (r.period_end, r.filed_at, r.form) == (date(2026, 9, 30), date(2026, 10, 25), "10-Q")
    assert r.url.endswith("/data/1318605/0001261025/0001-26-1025-index.htm")


def test_a_yearly_report_needs_no_sums() -> None:
    sales = flow(**{"fy24": 80, "fy25": 100})
    r = read(
        date(2026, 3, 1),
        Revenues=sales,
        OperatingIncomeLoss=flow(fy25=10),
        StockholdersEquity=[fact(40, "2025-12-31", "10-K")],
        LongTermDebtNoncurrent=[fact(8, "2025-12-31", "10-K")],
    )
    assert (r.revenue, r.revenue_before, r.operating_income, r.form) == (100, 80, 10, "10-K")


def test_a_corrected_number_replaces_the_first_one() -> None:
    late = {**SALES[4], "val": 95, "filed": "2026-11-20", "form": "10-Q/A"}
    r = read(Revenues=[late, *SALES])  # in any order
    assert r.revenue == 100 + 95 - 70


def test_a_renamed_sales_line_is_followed_only_when_both_agree() -> None:
    old, new = SALES[:4], SALES[3:]
    assert (
        read(Revenues=new, RevenueFromContractWithCustomerExcludingAssessedTax=old).revenue_before
        == 90
    )
    assert (
        read(Revenues=None, RevenueFromContractWithCustomerExcludingAssessedTax=SALES).revenue
        == 120
    )
    # Here the second line leaves something out, so it is a different number.
    smaller = [{**f, "val": f["val"] - 5} for f in old]
    with pytest.raises(SourceError, match="no clear revenue"):
        read(Revenues=new, RevenueFromContractWithCustomerExcludingAssessedTax=smaller)


NO_LOANS: dict[str, Any] = {
    "LongTermDebtNoncurrent": None,
    "LongTermDebtCurrent": None,
    "CommercialPaper": None,
}


@pytest.mark.parametrize(
    ("lines", "owed"),
    [
        ({"LongTermDebt": 30, "DebtCurrent": 6}, 36),
        ({"LongTermDebtNoncurrent": 20, "LongTermDebtCurrent": 4, "DebtCurrent": 9}, 29),
        ({"LongTermDebtNoncurrent": 20, "LongTermDebt": 23}, 23),
        ({"LongTermDebtNoncurrent": 20, "LongTermDebtCurrent": 0, "ShortTermBorrowings": 2}, 22),
        ({"LongTermDebtAndCapitalLeaseObligations": 20, "DebtCurrent": 5}, 25),
    ],
)
def test_nothing_borrowed_is_missed_or_counted_twice(lines: dict[str, int], owed: int) -> None:
    assert read(**{**NO_LOANS, **{k: [fact(v)] for k, v in lines.items()}}).owed == owed


def test_no_debt_line_is_not_called_no_debt() -> None:
    r = read(**NO_LOANS, Liabilities=[fact(10)])
    assert (r.owed, r.owed_is_everything) == (10, True)
    with pytest.raises(SourceError, match="no clear debt"):
        read(**NO_LOANS)  # it owes a lot, and we cannot tell how much of that is loans


@pytest.mark.parametrize(
    ("changes", "problem"),
    [
        ({"OperatingIncomeLoss": None}, "no operating income"),
        ({"OperatingIncomeLoss": flow(**{"9m26": 21})}, "no clear profit"),
        ({"StockholdersEquity": [fact(-5)]}, "no clear debt"),
        ({"StockholdersEquity": None}, "no clear equity, debt"),
        ({"Revenues": [{"form": "10-Q"}]}, "unexpected"),
    ],
)
def test_unclear_numbers_are_refused(changes: dict[str, Any], problem: str) -> None:
    with pytest.raises(SourceError, match=problem):
        read(**changes)


def test_old_reports_and_other_companies_are_refused() -> None:
    with pytest.raises(SourceError, match="newest SEC report"):
        read(date(2027, 6, 1))
    with pytest.raises(SourceError, match="another company"):
        parse_report("AAPL", 320193, body(), TODAY)
    answers: list[Any] = [[], {}, {"cik": 1318605}]
    for bad in answers:
        with pytest.raises(SourceError, match="unexpected"):
            parse_report("TSLA", 1318605, bad, TODAY)


def test_asks_the_sec_for_the_right_company() -> None:
    def answer(request: httpx.Request) -> httpx.Response:
        assert request.url == "https://data.sec.gov/api/xbrl/companyfacts/CIK0001318605.json"
        assert request.headers["User-Agent"] == "Site site@example.com"
        return httpx.Response(200, json=body())

    client = httpx.Client(transport=httpx.MockTransport(answer))
    sec = Sec("Site site@example.com", Getter("SEC", client=client))
    assert sec.report("TSLA", 1318605, TODAY).revenue == 120


GRADES = {"growth", "margin", "debt"}


@pytest.mark.parametrize(
    "value", [r["value"] for r in SAMPLE if r["key"] == "stockHealth"], ids=lambda v: v["url"][-4:]
)
def test_same_grades_as_the_web_app(value: dict[str, Any]) -> None:
    ours = health(CompanyReport.model_validate({k: v for k, v in value.items() if k not in GRADES}))
    for key in GRADES:
        assert ours[key]["status"] == value[key]["status"]
        assert ours[key]["value"] == pytest.approx(value[key]["value"])


@pytest.mark.parametrize(
    ("changes", "grades"),
    [
        ({"revenue": 110, "revenue_before": 100, "operating_income": 17}, "good good good"),
        ({"revenue": 100, "operating_income": 5, "owed": 51}, "ok ok ok"),
        ({"revenue": 99, "operating_income": -1, "owed": 151}, "weak weak weak"),
    ],
)
def test_limits(changes: dict[str, int], grades: str) -> None:
    base = {"revenue_before": 100, "owed": 50, "equity": 100}
    r = read().model_copy(update={**base, **changes})
    assert " ".join(health(r)[k]["status"] for k in ("growth", "margin", "debt")) == grades


def test_an_old_difference_between_two_names_for_sales_does_not_matter() -> None:
    old = fact(9, "2018-12-31", "10-K", "2019-02-01") | {"start": "2018-01-01"}
    r = read(
        Revenues=[old],
        RevenueFromContractWithCustomerExcludingAssessedTax=[old | {"val": 5}, *SALES],
    )
    assert (r.revenue, r.revenue_before) == (120, 90)


def test_debt_reported_as_notes() -> None:
    r = read(
        LongTermDebtNoncurrent=None,
        LongTermDebtCurrent=None,
        CommercialPaper=None,
        LongTermNotesAndLoans=[fact(30)],
        NotesPayableCurrent=[fact(3)],
    )
    assert (r.owed, r.owed_is_everything) == (33, False)
