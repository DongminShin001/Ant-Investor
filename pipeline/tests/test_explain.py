import json
from collections.abc import Callable
from datetime import date
from typing import Any

import pytest
from pydantic import BaseModel

from ant_pipeline.check_eval import FACTS
from ant_pipeline.explain import (
    MAX_ATTEMPTS,
    TIME_LIMIT,
    DraftBatch,
    Request,
    day_sentence,
    explain,
    stock_why,
)
from ant_pipeline.fact_check import CheckAnswer
from ant_pipeline.llm import LLM, LLMError, Refused, Unusable
from ant_pipeline.store import MemoryStore, make_word_rows, publish

DAY = date(2026, 12, 22)
TRUE_EN = "Tesla rose 6.2% after deliveries beat estimates."
LIE_EN = "Tesla rose 6.2% after a deal with Apple."


class FakeLLM:
    """Writes with `write` and checks with `evidence`; no network."""

    def __init__(
        self,
        name: str,
        write: Callable[[dict[str, Any]], str] = lambda _: TRUE_EN,
        evidence: Callable[[str], list[str]] = lambda t: [] if "Apple" in t else ["h1"],
        fail: tuple[type[BaseModel], ...] = (),
        batch_size: int = 20,
        error: LLMError | None = None,
    ) -> None:
        self.name = name
        self.batch_size = batch_size
        self._write = write
        self._evidence = evidence
        self._fail = fail
        self._error = error or LLMError("down")
        self.asked: list[type[BaseModel]] = []

    def ask[T: BaseModel](self, system: str, user: str, answer: type[T]) -> T:
        self.asked.append(answer)
        if answer in self._fail:
            raise self._error
        items = json.loads(user)
        if answer is DraftBatch:
            drafts = [
                {
                    "id": i["id"],
                    "headline_ids": ["h1"],
                    "texts": [
                        {
                            "lang": lang,
                            "field": f,
                            "text": self._write(i) if lang == "en" else "테슬라가 6.2% 올랐어요.",
                        }
                        for lang in ("en", "ko")
                        for f in i["fields"]
                    ],
                }
                for i in items
            ]
            return answer.model_validate({"drafts": drafts})
        texts = [
            {
                "id": i["id"],
                "lang": t["lang"],
                "field": t["field"],
                "claims": [{"claim": t["text"], "evidence": self._evidence(t["text"])}],
            }
            for i in items
            for t in i["TEXTS"]
        ]
        return answer.model_validate({"texts": texts})


def requests() -> list[Request]:
    return [stock_why("TSLA", DAY, FACTS), day_sentence("marketSentence", DAY, FACTS)]


def run(*providers: LLM, store: MemoryStore | None = None) -> tuple[MemoryStore, Any]:
    store = store or MemoryStore()
    return store, explain(store, providers, requests())


def test_true_text_is_published_in_both_languages_with_its_source() -> None:
    store, result = run(FakeLLM("google/a"), FakeLLM("openai/b"))
    assert result.held == {}
    for lang in ("en", "ko"):
        (why,) = store.rows["stockWhy", "TSLA", lang]
        assert why["time"] == "2026-12-22"
        assert why["headlineSource"] == {"name": "Example News", "url": "https://example.com/1"}
    assert store.rows["marketSentence", "", "en"] == {"date": "2026-12-22", "text": TRUE_EN}


def test_made_up_reason_is_never_published_and_the_old_text_stays() -> None:
    store, _ = run(FakeLLM("google/a"), FakeLLM("openai/b"))
    before = dict(store.rows)
    writer = FakeLLM("google/a", write=lambda _: LIE_EN)
    _, result = run(writer, FakeLLM("openai/b"), store=store)
    assert store.rows == before
    assert set(result.held) == {"stockWhy:TSLA", "marketSentence:"}
    assert writer.asked.count(DraftBatch) == MAX_ATTEMPTS
    assert not store.checks[-1]["published"]


def test_rejected_text_is_rewritten_with_the_reason() -> None:
    writer = FakeLLM("google/a", write=lambda i: TRUE_EN if i["PROBLEMS"] else LIE_EN)
    store, result = run(writer, FakeLLM("openai/b"))
    assert result.held == {}
    assert store.rows["marketSentence", "", "en"]["text"] == TRUE_EN


def test_one_bad_piece_does_not_hold_back_the_others() -> None:
    writer = FakeLLM(
        "google/a", write=lambda i: LIE_EN if i["id"].startswith("stockWhy") else TRUE_EN
    )
    store, result = run(writer, FakeLLM("openai/b"))
    assert set(result.held) == {"stockWhy:TSLA"}
    assert ("marketSentence", "", "en") in store.rows


def test_evidence_that_does_not_exist_is_not_accepted() -> None:
    store, result = run(FakeLLM("google/a"), FakeLLM("openai/b", evidence=lambda _: ["h9"]))
    assert store.rows == {}
    assert len(result.held) == 2


def test_a_headline_copied_word_for_word_counts_as_its_id() -> None:
    title = FACTS.headlines[0].title
    good, _ = run(FakeLLM("google/a"), FakeLLM("openai/b", evidence=lambda _: [title]))
    assert good.rows
    bad, result = run(FakeLLM("google/a"), FakeLLM("openai/b", evidence=lambda _: [title[:-1]]))
    assert bad.rows == {}
    assert "the checker named" in result.held["marketSentence:"][0]


def test_nothing_is_published_when_the_checker_is_down() -> None:
    store, result = run(FakeLLM("google/a"), FakeLLM("openai/b", fail=(CheckAnswer,)))
    assert store.rows == {}
    assert "could not be checked" in result.held["marketSentence:"][0]


def test_a_check_too_long_for_one_answer_is_asked_in_parts() -> None:
    class CutsLongAnswers(FakeLLM):
        def ask[T: BaseModel](self, system: str, user: str, answer: type[T]) -> T:
            if answer is CheckAnswer and len(json.loads(user)) > 1:
                raise Unusable("cut off")
            return super().ask(system, user, answer)

    _, result = run(FakeLLM("google/a"), CutsLongAnswers("openai/b"))
    assert len(result.published) == 2
    _, result = run(FakeLLM("google/a"), FakeLLM("b/b", fail=(CheckAnswer,), error=Unusable("cut")))
    assert len(result.held) == 2


def test_a_checker_that_refuses_us_is_not_asked_for_a_new_version() -> None:
    writer = FakeLLM("google/a")
    checker = FakeLLM("openai/b", fail=(CheckAnswer,), error=Refused("no card"))
    store, result = run(writer, checker)
    assert store.rows == {}
    assert result.held["stockWhy:TSLA"] == ["could not be checked: no card"]
    assert writer.asked == [DraftBatch]


def test_no_new_text_is_started_when_the_time_is_up() -> None:
    writer = FakeLLM("google/a", evidence=lambda _: [])
    checker = FakeLLM("openai/b", evidence=lambda _: [])
    clock = iter([0.0, 1.0, TIME_LIMIT])
    result = explain(MemoryStore(), [writer, checker], requests(), clock=lambda: next(clock))
    assert writer.asked == [DraftBatch]
    assert "no time left" in result.held["stockWhy:TSLA"][-1]


def test_when_the_writer_is_down_the_other_writes_and_they_swap() -> None:
    google, openai = FakeLLM("google/a", fail=(DraftBatch,)), FakeLLM("openai/b")
    store, result = run(google, openai)
    assert result.held == {}
    assert {(c["writer"], c["checker"]) for c in store.checks} == {("openai/b", "google/a")}


def test_two_different_companies_are_required() -> None:
    with pytest.raises(ValueError, match="different companies"):
        run(FakeLLM("google/a"), FakeLLM("google/b"))


def test_new_day_is_added_to_the_days_before() -> None:
    old = {
        "time": "2026-12-21",
        "easy": "x",
        "advanced": "y",
        "headline": None,
        "headlineSource": None,
        "basis": "none",
    }
    store = MemoryStore(rows={("stockWhy", "TSLA", lang): [old] for lang in ("en", "ko")})
    run(FakeLLM("google/a"), FakeLLM("openai/b"), store=store)
    assert [d["time"] for d in store.rows["stockWhy", "TSLA", "en"]] == ["2026-12-22", "2026-12-21"]


def test_ai_pieces_cannot_skip_the_fact_check() -> None:
    with pytest.raises(ValueError, match="fact-checked"):
        publish(MemoryStore(), "marketSentence", {"date": "2026-12-22", "text": "Up."})


def test_neither_language_is_saved_when_one_fails() -> None:
    store = MemoryStore()
    # The fake's Korean always says 6.2%, which these facts do not contain. The English is fine.
    facts = FACTS.model_copy(update={"numbers": {}})
    writer = FakeLLM("google/a", lambda _: "Tesla rose after deliveries beat estimates.")
    result = explain(store, [writer, FakeLLM("openai/b")], [stock_why("TSLA", DAY, facts)])
    assert result.published == [] and store.rows == {}
    assert all(p.startswith("ko.") for p in result.held["stockWhy:TSLA"])


def test_words_need_every_language() -> None:
    with pytest.raises(ValueError, match="needs words in"):
        make_word_rows("numberNotes", {"en": {"cpi": "x"}})


def test_an_ai_with_a_small_limit_gets_one_item_per_call() -> None:
    writer, checker = FakeLLM("google/a"), FakeLLM("openai/b", batch_size=1)
    _, result = run(writer, checker)
    assert len(result.published) == 2
    assert writer.asked == [DraftBatch]
    assert checker.asked == [CheckAnswer] * 2
