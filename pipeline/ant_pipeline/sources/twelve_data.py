"""Daily prices: https://twelvedata.com/docs (time_series).

The free plan is for building privately only. Showing the data to the public needs the
Venture plan and the credit line on the site ("Data provided by Twelve Data").
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import date
from itertools import pairwise
from time import sleep as real_sleep

import httpx

from . import Bar, SourceError
from .http import Getter

FREE_CALLS_PER_MINUTE = 8


class TwelveData:
    def __init__(
        self,
        api_key: str,
        calls_per_minute: int = FREE_CALLS_PER_MINUTE,
        client: httpx.Client | None = None,
        sleep: Callable[[float], None] = real_sleep,
    ) -> None:
        self._headers = {"Authorization": f"apikey {api_key}"}
        self._get = Getter(
            "Twelve Data",
            seconds_between=60 / calls_per_minute + 0.5,
            retry_after=61,
            client=client,
            sleep=sleep,
        )

    def daily(self, symbol: str, days: int) -> list[Bar]:
        params = {
            "symbol": symbol,
            "interval": "1day",
            "outputsize": str(days),
            "order": "asc",
            "adjust": "splits",
        }
        data = self._get.json("https://api.twelvedata.com/time_series", params, self._headers)
        try:
            if data.get("status") != "ok":
                raise SourceError(f"Twelve Data: {symbol}: error {data.get('code')}")
            bars = [
                Bar(
                    date.fromisoformat(v["datetime"][:10]),
                    float(v["open"]),
                    float(v["high"]),
                    float(v["low"]),
                    float(v["close"]),
                    int(float(v.get("volume") or 0)),  # exchange rates have no volume
                )
                for v in data["values"]
            ]
        except (AttributeError, KeyError, TypeError, ValueError) as e:
            raise SourceError(f"Twelve Data: {symbol}: unusable answer") from e
        if not bars or any(a.time >= b.time for a, b in pairwise(bars)):
            raise SourceError(f"Twelve Data: {symbol}: days missing or out of order")
        return bars
