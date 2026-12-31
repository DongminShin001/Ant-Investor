from pathlib import Path

import pytest
from pydantic import ValidationError

from ant_pipeline.content_map import MAP_PATH, load_content_map

ROOT = Path(__file__).resolve().parents[2]
PIECES = load_content_map()


def test_every_place_is_a_real_page() -> None:
    pages = ROOT / "apps/web/src/app/[lang]"
    for name, piece in PIECES.items():
        for route in piece.where:
            assert (pages / route.strip("/") / "page.tsx").is_file(), f"{name}: no page {route}"


def test_unknown_maker_is_rejected(tmp_path: Path) -> None:
    bad = tmp_path / "map.json"
    bad.write_text(MAP_PATH.read_text(encoding="utf-8").replace('"madeBy": "ai"', '"madeBy": "x"'))
    with pytest.raises(ValidationError):
        load_content_map(bad)


def test_every_ai_piece_says_what_it_must_answer(tmp_path: Path) -> None:
    text = MAP_PATH.read_text(encoding="utf-8")
    bad = tmp_path / "map.json"
    bad.write_text(text.replace('"madeBy": "data"', '"madeBy": "ai"', 1))
    with pytest.raises(ValidationError, match="need a brief"):
        load_content_map(bad)
