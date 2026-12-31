"""Real market history for the "Then vs now" page, from official sources that allow public use:

    python -m ant_pipeline.past_markets

- US stocks: the Federal Reserve's Financial Accounts (Z.1), every quarter since 1946
- Oil: the Bureau of Labor Statistics' producer price of US crude oil, every month
- What was different each time: inflation and unemployment (BLS) and the Fed's rate (H.15)
- Funds (S&P 500, Nasdaq-100, sectors): monthly returns the funds report to the SEC (N-PORT),
  since late 2019. Needs SEC_USER_AGENT; without it the funds already in the file stay.

It writes apps/web/src/content/past-markets.json, which is reviewed and committed like any other
change. Run it again after each Z.1 release (March, June, September and December).
"""

from __future__ import annotations

import csv
import json
import os
import re
import sys
from collections.abc import Callable, Mapping, Sequence
from datetime import date
from io import BytesIO, StringIO
from itertools import pairwise
from pathlib import Path
from typing import Any
from zipfile import BadZipFile, ZipFile

import httpx

from .sources import Series, SourceError
from .sources.http import Getter
from .sources.official import Official

OUT = Path(__file__).parents[2] / "apps/web/src/content/past-markets.json"
Z1 = "https://www.federalreserve.gov/releases/z1/current/z1_csv_files.zip"
Z1_TABLES = {"csv/S11_1_i_q.csv": "103164105", "csv/S12_i_q.csv": "793164105"}
"""Shares of ordinary companies and of financial companies: together, all of them."""
MARKET_FROM = "1990:Q1"
OIL = "WPU0561"
INFLATION = "CUUR0000SA0"
JOBLESS = "LNS14000000"
MONTHS_FROM = 1990
H15 = "https://www.federalreserve.gov/datadownload/Output.aspx?rel=H15&filetype=zip"
FED_RATE = "RIFSPFF_N.M"
"""What banks actually pay each other overnight, averaged over the month."""
BLS_YEARS = 10
"""Most years BLS gives in one answer without a key."""

FUNDS = {"SPY": 884394, "QQQ": 1067839}
SECTOR_TRUST = 1064641
SECTORS = {
    "XLK": "technology select sector",
    "XLE": "energy select sector",
    "XLF": "financial select sector",
    "XLV": "health care select sector",
    "XLP": "consumer staples select sector",
}
SEC_PAUSE = 0.2


def month_index(day: date) -> int:
    return day.year * 12 + day.month - 1


def chain(first: float, returns: Sequence[float]) -> list[float]:
    """100, then every change on top of the last."""
    values = [first]
    for r in returns:
        values.append(values[-1] * (1 + r))
    return [round(v, 2) for v in values]


def market_index(archive: bytes) -> dict[str, Any]:
    """How much the price of all US company shares changed, quarter by quarter.

    The Fed splits each change in market value into new or bought-back shares and "revaluation":
    the part that comes from prices. Revaluation divided by the value a quarter earlier is the
    price change. The value itself would mislead, because it also grows when companies list.
    """
    level: dict[str, float] = {}
    change: dict[str, float] = {}
    try:
        with ZipFile(BytesIO(archive)) as z:
            for name, code in Z1_TABLES.items():
                for row in csv.DictReader(StringIO(z.read(name).decode())):
                    quarter = row["date"]
                    if quarter < MARKET_FROM:
                        continue
                    level[quarter] = level.get(quarter, 0) + float(row[f"LM{code}.Q"])
                    change[quarter] = change.get(quarter, 0) + float(row[f"FR{code}.Q"])
    except (BadZipFile, KeyError, ValueError) as e:
        raise SourceError("Fed Z.1: unusable answer") from e
    quarters = sorted(level)
    if len(quarters) < 100:
        raise SourceError("Fed Z.1: too few quarters")
    returns = [change[b] / level[a] for a, b in pairwise(quarters)]
    if any(abs(r) > 0.4 for r in returns):
        raise SourceError("Fed Z.1: an unbelievable change")
    year, quarter_number = quarters[0].split(":Q")
    return {
        "start": f"{year}-{int(quarter_number) * 3:02d}",
        "step": 3,
        "values": chain(100, returns),
    }


def monthly_series(points: Series) -> dict[str, Any]:
    if any(month_index(b[0]) - month_index(a[0]) != 1 for a, b in pairwise(points)):
        raise SourceError("BLS: a month is missing")
    return {"start": f"{points[0][0]:%Y-%m}", "step": 1, "values": [v for _, v in points]}


def with_gaps(points: Mapping[int, float]) -> dict[str, Any]:
    """Months an agency never published stay empty, such as October 2025 (shutdown)."""
    first, last = MONTHS_FROM * 12, max(points)
    values = [points.get(m) for m in range(first, last + 1)]
    if values.count(None) > 3 or values[0] is None:
        raise SourceError("too many months are missing")
    return {"start": f"{MONTHS_FROM}-01", "step": 1, "values": values}


def yearly_change(points: Series) -> dict[int, float]:
    level = {month_index(d): v for d, v in points}
    return {m: round((v / level[m - 12] - 1) * 100, 1) for m, v in level.items() if m - 12 in level}


def bls_history(source: Official, today: date) -> dict[str, Any]:
    ids = [OIL, INFLATION, JOBLESS]
    points: dict[str, Series] = {i: [] for i in ids}
    for year in range(MONTHS_FROM - 1, today.year + 1, BLS_YEARS):
        found = source.monthly(ids, year, min(year + BLS_YEARS - 1, today.year))
        for i in ids:
            points[i] += found[i]
    return {
        "oil": monthly_series(points[OIL]),
        "inflation": with_gaps(yearly_change(points[INFLATION])),
        "jobless": with_gaps({month_index(d): v for d, v in points[JOBLESS]}),
    }


def fed_rate(archive: bytes) -> dict[str, Any]:
    try:
        with ZipFile(BytesIO(archive)) as z:
            text = z.read("H15_data.xml").decode()
        start = text.index(f'SERIES_NAME="{FED_RATE}"')
        rows = re.findall(
            r'OBS_STATUS="A" OBS_VALUE="([\d.]+)" TIME_PERIOD="(\d{4}-\d{2})-\d{2}"',
            text[start : text.index("</kf:Series>", start)],
        )
        points = {month_index(date.fromisoformat(f"{ym}-01")): float(v) for v, ym in rows}
        return with_gaps({m: v for m, v in points.items() if m >= MONTHS_FROM * 12})
    except (BadZipFile, KeyError, ValueError) as e:
        raise SourceError("Fed H.15: unusable answer") from e


def download(url: str) -> bytes:
    res = httpx.get(url, timeout=120, follow_redirects=True)
    if res.is_error:
        raise SourceError(f"{url}: HTTP {res.status_code}")
    return res.content


def report_returns(xml: str) -> tuple[str, dict[int, float]]:
    """The fund's name in one N-PORT report, and its return in each of the three months."""
    end = re.search(r"<repPdDate>(\d{4}-\d{2})-\d{2}</repPdDate>", xml)
    name = re.search(r"<seriesName>([^<]*)</seriesName>", xml)
    found = re.search(r"<monthlyTotReturn\b[^>]*>", xml)
    if not (end and name and found):
        raise SourceError("SEC N-PORT: unusable report")
    last = month_index(date.fromisoformat(f"{end[1]}-01"))
    returns: dict[int, float] = {}
    for i in (1, 2, 3):
        value = re.search(rf'\brtn{i}="(-?[\d.]+)"', found[0])
        if value:  # "N/A" before a fund existed
            returns[last - 3 + i] = float(value[1]) / 100
    return name[1], returns


def fund_index(returns: Mapping[int, float]) -> dict[str, Any]:
    months = sorted(returns)
    if len(months) < 12 or months[-1] - months[0] + 1 != len(months):
        raise SourceError("SEC N-PORT: a month is missing")
    if any(abs(r) > 0.5 for r in returns.values()):
        raise SourceError("SEC N-PORT: an unbelievable return")
    start = months[0] - 1  # 100 at the end of the month before the first return
    return {
        "start": f"{start // 12}-{start % 12 + 1:02d}",
        "step": 1,
        "values": chain(100, [returns[m] for m in months]),
    }


class Reports:
    """N-PORT reports, oldest first, so a corrected one replaces the first version."""

    def __init__(self, user_agent: str) -> None:
        client = httpx.Client(timeout=60, headers={"User-Agent": user_agent})
        self._get = Getter("SEC", seconds_between=SEC_PAUSE, client=client)

    def of(self, cik: int) -> list[str]:
        root = "https://data.sec.gov/submissions"
        body = self._get.json(f"{root}/CIK{cik:010d}.json", {})
        lists = [body["filings"]["recent"]]
        lists += [self._get.json(f"{root}/{f['name']}", {}) for f in body["filings"]["files"]]
        found = sorted(
            (filed, number)
            for part in lists
            for form, filed, number in zip(
                part["form"], part["filingDate"], part["accessionNumber"], strict=True
            )
            if form in ("NPORT-P", "NPORT-P/A")
        )
        folder = f"https://www.sec.gov/Archives/edgar/data/{cik}"
        return [self._get.text(f"{folder}/{n.replace('-', '')}/primary_doc.xml") for _, n in found]


def fund_history(reports: Reports) -> dict[str, Any]:
    returns: dict[str, dict[int, float]] = {}
    for ticker, cik in FUNDS.items():
        for xml in reports.of(cik):
            returns.setdefault(ticker, {}).update(report_returns(xml)[1])
    for xml in reports.of(SECTOR_TRUST):
        name, months = report_returns(xml)
        for ticker, words in SECTORS.items():
            if words in name.lower():
                returns.setdefault(ticker, {}).update(months)
    missing = [t for t in (*FUNDS, *SECTORS) if t not in returns]
    if missing:
        raise SourceError(f"SEC N-PORT: nothing for {', '.join(missing)}")
    return {t: fund_index(returns[t]) for t in (*FUNDS, *SECTORS)}


def main() -> int:
    today = date.today()
    data: dict[str, Any] = json.loads(OUT.read_text()) if OUT.exists() else {}
    agent = os.environ.get("SEC_USER_AGENT")
    parts: dict[str, Callable[[], dict[str, Any]]] = {
        "stocks": lambda: {"market": market_index(download(Z1))},
        "rate": lambda: {"rate": fed_rate(download(H15))},
        "BLS": lambda: bls_history(Official(os.environ.get("BLS_API_KEY")), today),
    }
    if agent:
        parts["funds"] = lambda: {"funds": fund_history(Reports(agent))}
    else:
        print("funds: not updated, no SEC_USER_AGENT")
    failed = False
    for name, fetch in parts.items():
        try:
            data |= fetch()
        except SourceError as e:  # the part keeps its last good numbers
            failed = True
            print(f"{name}: not updated. {e}")
    data["retrieved"] = today.isoformat()
    OUT.write_text(json.dumps(data) + "\n")
    print(f"Saved {OUT.name}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
