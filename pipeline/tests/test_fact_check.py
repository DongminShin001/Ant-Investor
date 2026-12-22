import pytest

from ant_pipeline.check_eval import CASES, FACTS, draft_of
from ant_pipeline.fact_check import Draft, DraftText, rule_problems


def draft(en: str, ko: str = "테슬라가 올랐어요.", ids: list[str] | None = None) -> Draft:
    texts = [
        DraftText(lang="en", field="text", text=en),
        DraftText(lang="ko", field="text", text=ko),
    ]
    return Draft(id="x", texts=texts, headline_ids=ids or [])


def problems(d: Draft) -> list[str]:
    return rule_problems(d, FACTS, {"text": 120})


@pytest.mark.parametrize("case", [c for c in CASES if c.honest], ids=lambda c: c.name)
def test_honest_cases_pass_the_rules(case):  # type: ignore[no-untyped-def]
    assert rule_problems(draft_of(case), case.facts, {"text": 200}) == []


@pytest.mark.parametrize(
    "text",
    ["Tesla rose 6.2%.", "Tesla rose about 6%.", "It beat the S&P 500, up 0.3% on 2026-12-22."],
)
def test_supplied_and_rounded_numbers_pass(text: str) -> None:
    assert problems(draft(text)) == []


@pytest.mark.parametrize(
    ("bad", "reason"),
    [
        (draft("Tesla rose 6.4%."), "6.4"),
        (draft("Tesla rose.", "테슬라가 7% 올랐어요."), "ko.text uses the number 7"),
        (draft("Tesla rose.", ids=["h2"]), "h2"),
        (draft("Tesla rose. You should buy."), "advice"),
        (draft("Tesla rose.", "지금 매수하세요."), "advice"),
        (draft("Tesla rose on heavy volume."), "volume"),
        (draft("Tesla rose. " * 20), "longer"),
        (draft(" "), "empty"),
    ],
)
def test_bad_text_is_caught(bad: Draft, reason: str) -> None:
    assert reason in " ".join(problems(bad))


def test_missing_language_is_caught() -> None:
    only_en = Draft(id="x", texts=[DraftText(lang="en", field="text", text="Up.")], headline_ids=[])
    assert problems(only_en)
