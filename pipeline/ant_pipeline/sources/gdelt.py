"""News headlines from GDELT's public files.

GDELT's search API allows one call every few seconds per address, and cloud servers share
addresses, so it is often blocked for us. The same articles are published as files without a
limit: https://blog.gdeltproject.org/?p=14974. One download covers every stock.

GDELT allows any use, including commercial, with a credit and a link (gdeltproject.org/about).
It gives titles and links, not article text, and that is all we need and show.
"""

from __future__ import annotations

import json
import re
import time
import zlib
from collections.abc import Callable, Mapping
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta

import httpx

from . import Article, SourceError

# The official data.gdeltproject.org is this Google Cloud bucket; only this address has https.
FILES = "https://storage.googleapis.com/data.gdeltproject.org/gdeltv3/gal"
MINUTE = timedelta(minutes=1)
LATE = timedelta(hours=1)
"""GDELT reads an article some time after it appears."""
AT_ONCE = 16
TRIES = 4
MAX_MISSING_HOURS = 0.25
"""Most minutes have no file, but nearly every hour has one. With more hours missing than this
share, saying "no news" would be a guess."""


def tidy(title: str) -> str:
    """GDELT puts spaces around punctuation: "Tesla ' s sales , up 5 %"."""
    title = re.sub(r"\s+", " ", title).strip()
    title = re.sub(r"(\w) ([’']) (s|t|re|ve|ll|d|m)\b", r"\1\2\3", title)
    title = re.sub(r"\s+([,.;:!?%)])", r"\1", title)
    title = re.sub(r"([$(])\s+", r"\1", title)
    title = re.sub(r"\s*\|[^|]*$", "", title)  # "... | Reuters"
    return re.sub(r"(?<!\.)\.$", "", title)


class Gdelt:
    def __init__(
        self,
        sites: Mapping[str, str],
        client: httpx.Client | None = None,
        sleep: Callable[[float], None] = time.sleep,
        clock: Callable[[], datetime] = lambda: datetime.now(UTC),
    ) -> None:
        self._sites = sites
        self._client = client or httpx.Client(timeout=30)
        self._sleep = sleep
        self._clock = clock

    def articles(self, start: datetime, end: datetime) -> list[Article]:
        first = start.astimezone(UTC).replace(second=0, microsecond=0) + MINUTE
        last = min(end.astimezone(UTC) + LATE, self._clock())
        minutes = [first + MINUTE * i for i in range(max(0, int((last - first) / MINUTE)))]
        with ThreadPoolExecutor(AT_ONCE) as pool:
            files = list(pool.map(self._file, minutes))

        hours = {m.replace(minute=0) for m in minutes}
        seen = {m.replace(minute=0) for m, f in zip(minutes, files, strict=True) if f is not None}
        if len(hours - seen) > MAX_MISSING_HOURS * len(hours) or not seen:
            raise SourceError(f"GDELT: {len(hours - seen)} of {len(hours)} hours are missing")
        # The same article can be in several files.
        found = {a.url: a for f in files for a in f or [] if start < a.seen_at <= end}
        return sorted(found.values(), key=lambda a: a.seen_at, reverse=True)

    def _file(self, minute: datetime) -> list[Article] | None:
        """One minute's articles from the sites we know, or None if there is no file."""
        url = f"{FILES}/{minute:%Y%m%d%H%M%S}.gal.json.gz"
        problem = ""
        for attempt in range(TRIES):
            if attempt:
                self._sleep(2.0**attempt)
            try:
                res = self._client.get(url)
            except httpx.HTTPError as e:
                problem = type(e).__name__
                continue
            if res.status_code == 404:
                return None
            if res.is_error:
                problem = f"HTTP {res.status_code}"
                continue
            try:
                lines = zlib.decompress(res.content, zlib.MAX_WBITS | 16).splitlines()
            except zlib.error:
                problem = "a broken file"
                continue
            return [a for line in lines if (a := self._article(line))]
        raise SourceError(f"GDELT: {problem} ({TRIES} tries)")

    def _article(self, line: bytes) -> Article | None:
        try:
            a = json.loads(line)
            site = self._site(a["domain"])
            if (
                site is None
                or a["lang"] != "en"
                or not a["url"].startswith(("https://", "http://"))
            ):
                return None
            title = tidy(a["title"]).removesuffix(f" - {site}")
            return Article(title, site, a["url"], datetime.fromisoformat(a["date"]))
        except (AttributeError, KeyError, TypeError, ValueError):
            return None  # one odd line among thousands

    def _site(self, domain: str) -> str | None:
        """The site's name, also for a section such as money.cnn.com."""
        while domain:
            if domain in self._sites:
                return self._sites[domain]
            domain = domain.partition(".")[2]
        return None
