"""The accuracy test set itself: what we can check without asking an AI."""

import json
import re
from typing import Any

from pydantic import BaseModel
from test_explain import FakeLLM

from ant_pipeline.past_moves import load, verdicts

MOVES = load()


def test_the_known_reason_is_among_the_headlines_we_choose() -> None:
    missed = [m.id for m in MOVES if not any(re.search(m.reason_in, h.title) for h in m.found())]
    assert missed == []


def test_headlines_that_do_not_explain_the_move_do_not_give_it_away() -> None:
    tricky = [m for m in MOVES if m.unrelated]
    assert len(tricky) >= 10
    for m in tricky:
        assert not any(re.search(m.reason_in, h.title) for h in m.unrelated_headlines())


def test_not_knowing_is_not_counted_as_wrong() -> None:
    a, b = MOVES[:2]
    found = verdicts(FakeLLM("x/y"), [a, b], {a.id: ("We don't know why.", "none")})
    assert found == {a.id: "said unknown", b.id: "held back"}


class Judge:
    name = "x/y"
    batch_size = 20

    def __init__(self, compared: list[str]) -> None:
        self._compared = compared

    def ask[T: BaseModel](self, system: str, user: str, answer: type[T]) -> T:
        items: list[dict[str, Any]] = json.loads(user)
        pairs = zip(items, self._compared, strict=True)
        return answer.model_validate({"items": [{"id": i["id"], "compared": c} for i, c in pairs]})


def test_the_right_event_without_the_detail_is_neither_right_nor_wrong() -> None:
    moves = MOVES[:3]
    texts = {m.id: ("It fell after its report.", "news") for m in moves}
    found = verdicts(Judge(["same", "less exact", "different"]), moves, texts)
    assert list(found.values()) == ["right", "less exact", "wrong"]
