"""News headlines: https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/

GDELT allows any use, including commercial, with a credit and a link (gdeltproject.org/about).
It gives titles and links, not article text, and that is all we need and show.
"""

from __future__ import annotations

import re
from collections.abc import Callable, Mapping
from datetime import UTC, datetime
from time import sleep as real_sleep

import httpx

from . import Article, SourceError
from .http import Getter

URL = "https://api.gdeltproject.org/api/v2/doc/doc"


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
        sleep: Callable[[float], None] = real_sleep,
    ) -> None:
        self._sites = sites
        # They allow one call every 5 seconds per address, and cloud servers share addresses,
        # so another user's calls often use up our turn. Patience is the only fix.
        self._get = Getter(
            "GDELT", seconds_between=8, retry_after=10, tries=7, client=client, sleep=sleep
        )

    def search(self, query: str, start: datetime, end: datetime) -> list[Article]:
        params = {
            "query": f"{query} sourcelang:english",
            "mode": "artlist",
            "format": "json",
            "maxrecords": "250",
            "startdatetime": f"{start.astimezone(UTC):%Y%m%d%H%M%S}",
            "enddatetime": f"{end.astimezone(UTC):%Y%m%d%H%M%S}",
        }
        data = self._get.json(URL, params)
        try:
            # {} means nothing was found.
            articles = [
                Article(
                    tidy(a["title"]),
                    self._sites[domain],
                    a["url"],
                    datetime.strptime(a["seendate"], "%Y%m%dT%H%M%SZ").replace(tzinfo=UTC),
                )
                for a in data.get("articles", [])
                if (domain := a["domain"].removeprefix("www.")) in self._sites
                and a["url"].startswith(("https://", "http://"))
            ]
        except (AttributeError, KeyError, TypeError, ValueError) as e:
            raise SourceError("GDELT: unusable answer") from e
        return [a for a in articles if start <= a.seen_at <= end]
