"""One polite request for every provider: waits between calls and retries what may pass."""

from __future__ import annotations

import time
from collections.abc import Callable, Mapping
from typing import Any

import httpx

from . import NotFound, SourceError

TRIES = 3


class Getter:
    def __init__(
        self,
        name: str,
        *,
        seconds_between: float = 0,
        retry_after: float = 5,
        client: httpx.Client | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._name = name
        self._gap = seconds_between
        self._retry_after = retry_after
        self._client = client or httpx.Client(timeout=30)
        self._sleep = sleep
        self._used = False

    def json(
        self, url: str, params: Mapping[str, str], headers: Mapping[str, str] | None = None
    ) -> Any:
        """The parsed answer. Errors name the provider and status only: URLs can hold keys."""
        return self._ask("GET", url, _json, params=params, headers=headers)

    def post_json(self, url: str, body: Mapping[str, Any]) -> Any:
        """Like `json`, for providers that take their question in the body."""
        return self._ask("POST", url, _json, json=body)

    def text(self, url: str, params: Mapping[str, str] | None = None) -> str:
        """The answer as text, for files and pages."""
        return self._ask("GET", url, lambda res: res.text, params=params)

    def _ask[T](
        self, method: str, url: str, read: Callable[[httpx.Response], T], **request: Any
    ) -> T:
        problem = ""
        for attempt in range(TRIES):
            if attempt:
                self._sleep(self._retry_after * attempt)
            elif self._used:
                self._sleep(self._gap)
            self._used = True
            try:
                res = self._client.request(method, url, **request)
            except httpx.HTTPError as e:
                problem = type(e).__name__
                continue
            if res.status_code == 429 or res.status_code >= 500:
                problem = f"HTTP {res.status_code}"
                continue
            if res.is_error:
                kind = NotFound if res.status_code == 404 else SourceError
                raise kind(f"{self._name}: HTTP {res.status_code}")
            try:
                data = read(res)
            except ValueError:
                problem = "the answer was not JSON"
                continue
            # Some providers answer 200 with the error inside.
            if isinstance(data, dict) and data.get("code") == 429:
                problem = "rate limit"
                continue
            return data
        raise SourceError(f"{self._name}: {problem} ({TRIES} tries)")


def _json(res: httpx.Response) -> Any:
    return res.json()
