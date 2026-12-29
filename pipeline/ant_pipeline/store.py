"""Where checked content is saved: Supabase, or memory in tests."""

from __future__ import annotations

import os
from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Any, Literal, Protocol

import httpx
from pydantic import TypeAdapter

from .content_map import MadeBy, load_content_map
from .content_models import PER_STOCK, clean
from .fact_check import LANGS, Lang

Locale = Literal["all", "en", "ko"]
MAP = load_content_map()


def shows_prices() -> bool:
    """The site's own switch, off unless it says "on". Without it, visitors must not be able to
    reach a price anywhere: not on the site, not in the email, not in the public database."""
    return os.environ.get("SHOW_PRICES", "").strip() == "on"


@dataclass(frozen=True)
class Row:
    key: str
    item: str
    locale: Locale
    value: Any


class Store(Protocol):
    def get(self, key: str, item: str, locale: Locale) -> Any | None: ...

    def save(self, rows: list[Row]) -> None:
        """All rows or none, so two languages never disagree."""

    def log_check(self, entry: dict[str, Any]) -> None: ...


def make_row(key: str, value: object, *, item: str = "", locale: Locale = "all") -> Row:
    """Check a value against the map and its model. Raises before anything is saved."""
    if key not in MAP:
        raise ValueError(f"{key!r} is not in the content map")
    if (key in PER_STOCK) != bool(item):
        raise ValueError(f"{key!r} {'needs' if key in PER_STOCK else 'does not take'} a ticker")
    return Row(key, item, locale, clean(key, value))


def make_word_rows(key: str, words: Mapping[Lang, object], *, item: str = "") -> list[Row]:
    """Rows for words, one per site language. Raises unless every language is there and valid,
    so saving them in one `Store.save` updates English and Korean together or not at all."""
    if set(words) != set(LANGS):
        raise ValueError(f"{key!r} needs words in {LANGS}, got {tuple(words)}")
    return [make_row(key, words[lang], item=item, locale=lang) for lang in LANGS]


def publish(store: Store, key: str, value: object, *, item: str = "") -> None:
    """Save a piece made from data or rules. AI text must go through `explain.explain`."""
    row = make_row(key, value, item=item)
    if MAP[key].made_by is MadeBy.AI:
        raise ValueError(f"{key!r} is written by the AI and must be fact-checked first")
    if MAP[key].made_by is MadeBy.PERSON:
        raise ValueError(f"{key!r} needs both languages: save its rows together")
    store.save([row])


@dataclass
class MemoryStore:
    rows: dict[tuple[str, str, str], Any] = field(default_factory=dict)
    checks: list[dict[str, Any]] = field(default_factory=list)

    def get(self, key: str, item: str, locale: Locale) -> Any | None:
        return self.rows.get((key, item, locale))

    def save(self, rows: list[Row]) -> None:
        self.rows.update({(r.key, r.item, r.locale): r.value for r in rows})

    def log_check(self, entry: dict[str, Any]) -> None:
        self.checks.append(entry)


_PAGE = 500
_ROWS = TypeAdapter(list[dict[str, Any]])


class SupabaseStore:
    """Uses the secret key, so it must only ever run in the pipeline."""

    def __init__(self, url: str, secret_key: str, client: httpx.Client | None = None) -> None:
        self._url = f"{url.rstrip('/')}/rest/v1"
        self._headers = {"apikey": secret_key}
        self._client = client or httpx.Client(timeout=30)

    def problem(self) -> str | None:
        """What is wrong with the database settings, in words the owner can act on."""
        # The newest column the pipeline needs, so it also notices files that were not run.
        params = {"select": "is_public", "limit": "1"}
        try:
            res = self._client.get(
                f"{self._url}/site_content", params=params, headers=self._headers
            )
        except httpx.HTTPError as e:
            return f"The database did not answer ({type(e).__name__}). Check SUPABASE_URL."
        if res.status_code in (401, 403):
            return "The database refused the key. SUPABASE_SECRET_KEY must start with sb_secret_."
        if res.status_code in (400, 404):
            return (
                "The database tables are missing or old. Run every file in supabase/migrations "
                "in the Supabase SQL Editor, in order."
            )
        return f"The database answered HTTP {res.status_code}." if res.is_error else None

    def get(self, key: str, item: str, locale: Locale) -> Any | None:
        params = {
            "select": "value",
            "key": f"eq.{key}",
            "item": f"eq.{item}",
            "locale": f"eq.{locale}",
        }
        res = self._client.get(f"{self._url}/site_content", params=params, headers=self._headers)
        res.raise_for_status()
        rows = _ROWS.validate_json(res.content)
        return rows[0]["value"] if rows else None

    def save(self, rows: list[Row]) -> None:
        now = datetime.now(UTC).isoformat()
        body = [
            {
                "key": r.key,
                "item": r.item,
                "locale": r.locale,
                "value": r.value,
                "updated_at": now,
                "is_public": shows_prices() or not MAP[r.key].needs_prices,
            }
            for r in rows
        ]
        # One request is one transaction.
        self._post("site_content", body, "resolution=merge-duplicates")

    def log_check(self, entry: dict[str, Any]) -> None:
        self._post("content_checks", [entry], "return=minimal")

    def table_rows(self, table: str, params: dict[str, str]) -> list[dict[str, Any]]:
        """All rows of a private table. `params` must include `order`, so pages don't overlap."""
        found: list[dict[str, Any]] = []
        while True:
            page = {**params, "limit": str(_PAGE), "offset": str(len(found))}
            res = self._client.get(f"{self._url}/{table}", params=page, headers=self._headers)
            res.raise_for_status()
            rows = _ROWS.validate_json(res.content)
            found += rows
            if len(rows) < _PAGE:
                return found

    def add_new(self, table: str, rows: list[dict[str, Any]], unique: str) -> None:
        """Insert rows, leaving any that already exist (same `unique` columns) untouched."""
        if rows:
            self._post(f"{table}?on_conflict={unique}", rows, "resolution=ignore-duplicates")

    def _post(self, table: str, body: list[dict[str, Any]], prefer: str) -> None:
        headers = {**self._headers, "Prefer": prefer}
        res = self._client.post(f"{self._url}/{table}", json=body, headers=headers)
        res.raise_for_status()
