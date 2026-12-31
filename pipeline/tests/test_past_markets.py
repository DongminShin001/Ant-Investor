from datetime import date
from io import BytesIO
from zipfile import ZipFile

import pytest

from ant_pipeline.past_markets import (
    Z1_TABLES,
    fund_index,
    market_index,
    month_index,
    monthly_series,
    report_returns,
)
from ant_pipeline.sources import SourceError

REPORT = """<genInfo><seriesName>Made-Up Select Sector Fund</seriesName>
<repPdEnd>2025-09-30</repPdEnd><repPdDate>2025-03-31</repPdDate></genInfo>
<monthlyTotReturn rtn1="{0}" rtn2="-2.00" rtn3="3.00" classId="C1"/>"""


def z1(quarters: int, change: float) -> bytes:
    """Both tables start at 100; the value also grows by new shares, which must not count."""
    out = BytesIO()
    with ZipFile(out, "w") as z:
        for name, code in Z1_TABLES.items():
            rows = [f"date,LM{code}.Q,FR{code}.Q", "1989:Q4,1,1"]
            rows += [f"{1990 + i // 4}:Q{i % 4 + 1},100,{change}" for i in range(quarters)]
            z.writestr(name, "\n".join(rows))
    return out.getvalue()


def test_only_price_changes_move_the_market_line() -> None:
    got = market_index(z1(120, 10))
    assert (got["start"], got["step"]) == ("1990-03", 3)
    assert got["values"][:3] == [100, 110, 121]


@pytest.mark.parametrize("bad", [b"not a zip", z1(20, 1), z1(120, 60)])
def test_unusable_market_files_are_refused(bad: bytes) -> None:
    with pytest.raises(SourceError):
        market_index(bad)


def test_a_report_covers_three_months() -> None:
    name, returns = report_returns(REPORT.format("1.50"))
    assert name == "Made-Up Select Sector Fund"
    assert returns == {
        2025 * 12: 0.015,
        2025 * 12 + 1: -0.02,
        2025 * 12 + 2: 0.03,
    }
    assert len(report_returns(REPORT.format("N/A"))[1]) == 2


def test_fund_line_starts_before_the_first_return_and_has_no_gaps() -> None:
    months = {2020 * 12 + i: 0.1 for i in range(12)}
    got = fund_index(months)
    assert got["start"] == "2019-12"
    assert got["values"][:2] == [100, 110]
    del months[2020 * 12 + 5]
    with pytest.raises(SourceError):
        fund_index(months | {2021 * 12: 0.1})


def test_missing_oil_month_is_refused() -> None:
    points = [(date(2020, 1, 1), 50.0), (date(2020, 2, 1), 60.0)]
    assert monthly_series(points)["start"] == "2020-01"
    assert month_index(date(2020, 1, 1)) == 2020 * 12
    with pytest.raises(SourceError):
        monthly_series([*points, (date(2020, 4, 1), 60.0)])
