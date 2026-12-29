"""NOT USED. FRED's terms (https://fred.stlouisfed.org/legal/terms/, prohibitions j and p) forbid
storing its content, putting it in a database and commercial use without written consent.
`official.py` asks the agencies that make the numbers instead.

US economic numbers: https://fred.stlouisfed.org/docs/api/fred/

Only series made by the US government or the Fed. Others on FRED (S&P 500, VIX, consumer
sentiment) belong to companies or universities and need their permission to be shown.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import date
from time import sleep as real_sleep

import httpx

from . import SourceError
from .http import Getter

URL = "https://api.stlouisfed.org/fred"


class Fred:
    def __init__(
        self,
        api_key: str,
        client: httpx.Client | None = None,
        sleep: Callable[[float], None] = real_sleep,
    ) -> None:
        self._auth = {"api_key": api_key, "file_type": "json"}
        self._get = Getter("FRED", seconds_between=0.5, client=client, sleep=sleep)

    def series(self, series_id: str, start: date, units: str = "lin") -> list[tuple[date, float]]:
        params = {
            **self._auth,
            "series_id": series_id,
            "observation_start": start.isoformat(),
            "units": units,
        }
        data = self._get.json(f"{URL}/series/observations", params)
        try:
            values = [
                (date.fromisoformat(o["date"]), float(o["value"]))
                for o in data["observations"]
                if o["value"] != "."  # no value that day, e.g. a holiday
            ]
        except (KeyError, TypeError, ValueError) as e:
            raise SourceError(f"FRED: {series_id}: unusable answer") from e
        if len(values) < 2:
            raise SourceError(f"FRED: {series_id}: too few values")
        return sorted(values)

    def next_release(self, release_id: int, today: date) -> date | None:
        params = {
            **self._auth,
            "release_id": str(release_id),
            "include_release_dates_with_no_data": "true",
            "sort_order": "desc",
            "limit": "40",
        }
        data = self._get.json(f"{URL}/release/dates", params)
        try:
            days = [date.fromisoformat(r["date"]) for r in data["release_dates"]]
        except (KeyError, TypeError, ValueError) as e:
            raise SourceError(f"FRED: release {release_id}: unusable answer") from e
        return min((d for d in days if d > today), default=None)
