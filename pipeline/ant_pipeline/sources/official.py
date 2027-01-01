"""US economic numbers straight from the agencies that make them. All free, no key needed.

Not from FRED: its terms forbid saving its content in a database. These sources allow it, some
with a notice (`dict.footer.official` on the site):

- Bureau of Labor Statistics: https://www.bls.gov/developers/termsOfService.htm
- New York Fed: https://www.newyorkfed.org/privacy/termsofuse
- US Treasury, the Fed's H.10 release and the Office of Financial Research: US government work
"""

from __future__ import annotations

import csv
import re
from collections.abc import Callable, Sequence
from datetime import date, datetime
from io import StringIO
from itertools import pairwise
from time import sleep as real_sleep
from typing import Any

import httpx

from . import NotFound, RateRange, Series, SourceError, StressDay
from .http import Getter

BLS = "https://api.bls.gov/publicAPI"
NY_FED = "https://markets.newyorkfed.org/api/rates/unsecured/effr/search.json"
TREASURY = (
    "https://home.treasury.gov/resource-center/data-chart-center/interest-rates"
    "/daily-treasury-rates.csv/{year}/all"
)
H10_WON = "https://www.federalreserve.gov/releases/h10/hist/dat00_ko.htm"
STRESS = "https://www.financialresearch.gov/financial-stress-index/data/fsi.csv"
STRESS_PARTS = {
    "credit": "Credit",
    "stocks": "Equity valuation",
    "safeAssets": "Safe assets",
    "funding": "Funding",
    "swings": "Volatility",
}
"""Our name for each part, and its column in the file."""
WON_ROW = re.compile(r">\s*(\d{1,2}-[A-Z]{3}-\d{2})\s*</t[hd]>\s*<td[^>]*>\s*([\d.]+)\s*<", re.I)


class Official:
    def __init__(
        self,
        bls_key: str | None = None,
        client: httpx.Client | None = None,
        sleep: Callable[[float], None] = real_sleep,
    ) -> None:
        """Without a key BLS allows 25 questions a day per internet address. GitHub's machines
        share theirs, so a free key helps if that limit is ever hit."""
        self._bls_key = bls_key
        client = client or httpx.Client(timeout=60, follow_redirects=True)

        def getter(name: str) -> Getter:
            return Getter(name, client=client, sleep=sleep)

        self._bls = getter("BLS")
        self._ny_fed = getter("New York Fed")
        self._treasury = getter("Treasury")
        self._fed = getter("Fed H.10")
        self._ofr = getter("OFR")

    def monthly(
        self, series_ids: Sequence[str], first_year: int, last_year: int
    ) -> dict[str, Series]:
        body: dict[str, Any] = {
            "seriesid": list(series_ids),
            "startyear": str(first_year),
            "endyear": str(last_year),
        }
        if self._bls_key:
            body["registrationkey"] = self._bls_key
        version = "v2" if self._bls_key else "v1"
        data = self._bls.post_json(f"{BLS}/{version}/timeseries/data/", body)
        # Their message can repeat the key, so it is never shown.
        if not isinstance(data, dict) or data.get("status") != "REQUEST_SUCCEEDED":
            raise SourceError("BLS: the request was refused (often the daily limit)")
        try:
            found = {
                s["seriesID"]: sorted(
                    (date(int(o["year"]), int(o["period"][1:]), 1), float(o["value"]))
                    for o in s["data"]
                    if o["value"] != "-" and o["period"] != "M13"  # never published; yearly average
                )
                for s in data["Results"]["series"]
            }
        except (KeyError, TypeError, ValueError) as e:
            raise SourceError("BLS: unusable answer") from e
        if any(not found.get(i) for i in series_ids):
            raise SourceError("BLS: a series is missing")
        return found

    def fed_range(self, start: date, end: date) -> list[RateRange]:
        params = {"startDate": start.isoformat(), "endDate": end.isoformat(), "type": "rate"}
        data = self._ny_fed.json(NY_FED, params)
        try:
            days = [
                RateRange(
                    date.fromisoformat(r["effectiveDate"]),
                    float(r["targetRateFrom"]),
                    float(r["targetRateTo"]),
                )
                for r in data["refRates"]
            ]
        except (KeyError, TypeError, ValueError) as e:
            raise SourceError("New York Fed: unusable answer") from e
        if not days or any(not 0 <= d.low < d.high < 25 for d in days):
            raise SourceError("New York Fed: no believable rate")
        return sorted(days, key=lambda d: d.day)

    def ten_year(self, today: date) -> Series:
        found: Series = []
        # In early January this year's file has too few days, or does not exist yet.
        for year in (today.year, today.year - 1):
            params = {
                "type": "daily_treasury_yield_curve",
                "field_tdr_date_value": str(year),
                "_format": "csv",
            }
            try:
                text = self._treasury.text(TREASURY.format(year=year), params)
            except NotFound:
                if year == today.year and today.month == 1:
                    continue
                raise
            try:
                found += [
                    (datetime.strptime(r["Date"], "%m/%d/%Y").date(), float(r["10 Yr"]))
                    for r in csv.DictReader(StringIO(text))
                    if r["10 Yr"]
                ]
            except (KeyError, TypeError, ValueError) as e:
                raise SourceError("Treasury: unusable answer") from e
            if len(found) >= 2:
                return sorted(found)
        raise SourceError("Treasury: too few values")

    def won_per_dollar(self) -> Series:
        rows = WON_ROW.findall(self._fed.text(H10_WON))
        try:
            found = [(datetime.strptime(d, "%d-%b-%y").date(), float(v)) for d, v in rows]
        except ValueError as e:
            raise SourceError("Fed H.10: unusable answer") from e
        if len(found) < 2:
            raise SourceError("Fed H.10: too few values")
        return sorted(found)

    def stress(self) -> list[StressDay]:
        try:
            days = [
                StressDay(
                    date.fromisoformat(r["Date"]),
                    float(r["OFR FSI"]),
                    {ours: float(r[theirs]) for ours, theirs in STRESS_PARTS.items()},
                )
                for r in csv.DictReader(StringIO(self._ofr.text(STRESS)))
                if r["OFR FSI"]
            ]
        except (KeyError, TypeError, ValueError) as e:
            raise SourceError("OFR: unusable answer") from e
        if not days or any(a.day >= b.day for a, b in pairwise(days)):
            raise SourceError("OFR: the days are not in order")
        return days
