"""Read the content map: which piece of changing content goes where on the site.

The map is apps/web/src/content/map.json. The web app type-checks its pages
against the same file, so jobs and pages cannot disagree about what exists.
"""

from __future__ import annotations

from enum import StrEnum
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter

MAP_PATH = Path(__file__).resolve().parents[2] / "apps/web/src/content/map.json"


class MadeBy(StrEnum):
    DATA = "data"
    """Copied from a data provider."""
    RULES = "rules"
    """Calculated by our own code."""
    AI = "ai"
    """Written by the AI: words only, never numbers or labels."""
    PERSON = "person"
    """Written by a person, such as a corrected explanation."""


class ContentPiece(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True, populate_by_name=True)

    where: list[str] = Field(min_length=1)
    """Page routes that show it, e.g. /stock/[ticker]."""
    made_by: MadeBy = Field(alias="madeBy")
    source: str = Field(min_length=1)
    updates: str = Field(min_length=1)
    max_age_hours: int | None = Field(alias="maxAgeHours", gt=0)
    """Alert when it is older than this. None = only changes when something happens."""

    needs_prices: bool = Field(alias="needsPrices")
    """Shows a price or something calculated from one, so the site may only show it with a price
    licence (`SHOW_PRICES` in the web app)."""


_MAP = TypeAdapter(dict[str, ContentPiece])


def load_content_map(path: Path = MAP_PATH) -> dict[str, ContentPiece]:
    return _MAP.validate_json(path.read_text(encoding="utf-8"))
