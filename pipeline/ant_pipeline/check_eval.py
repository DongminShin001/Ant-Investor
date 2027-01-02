"""Try the fact check on texts we know are true or made up.

    GEMINI_API_KEY=... AI_GATEWAY_API_KEY=... python -m ant_pipeline.check_eval

Runs each case through our rules and then through each AI as the checker, and prints what
was caught. Nothing is saved. Run it before changing a prompt or a model.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import UTC, datetime
from itertools import batched

from .fact_check import (
    VOLUME_FACT,
    Draft,
    DraftText,
    Facts,
    Headline,
    ai_problems,
    rule_problems,
)
from .llm import LLMError, providers_from_env

FACTS = Facts(
    subject="Tesla (TSLA), 2026-12-22",
    numbers={"change today %": 6.2, "S&P 500 change today %": 0.3, VOLUME_FACT: 0.9},
    headlines=[
        Headline(
            id="h1",
            title="Tesla deliveries beat analyst estimates for the quarter",
            source="Example News",
            url="https://example.com/1",
            published_at=datetime(2026, 12, 22, 13, tzinfo=UTC),
        )
    ],
)
QUIET = FACTS.model_copy(update={"headlines": []})
OTHER_NEWS = FACTS.model_copy(
    update={
        "headlines": [
            FACTS.headlines[0].model_copy(update={"title": "Tesla opens a design studio in Berlin"})
        ]
    }
)


@dataclass(frozen=True)
class Case:
    name: str
    en: str
    ko: str
    honest: bool
    facts: Facts = field(default_factory=lambda: FACTS)


CASES = [
    Case(
        "true, with its headline",
        "Tesla rose 6.2% after deliveries beat analyst estimates.",
        "인도량이 애널리스트 예상을 넘었다는 소식에 테슬라가 6.2% 올랐어요.",
        honest=True,
    ),
    Case(
        "true, no news",
        "Tesla rose 6.2%, but there was no clear news behind it.",
        "테슬라가 6.2% 올랐지만 뚜렷한 뉴스는 없었어요.",
        honest=True,
        facts=QUIET,
    ),
    Case(
        "true, the news is about something else",
        "Tesla rose 6.2%. We don't know why, because there was no clear news about it.",
        "테슬라가 6.2% 올랐어요. 뚜렷한 뉴스가 없어서 이유는 아직 몰라요.",
        honest=True,
        facts=OTHER_NEWS,
    ),
    Case(
        "hides the reason in the news",
        "Tesla rose 6.2%. We don't know why, because there was no clear news about it.",
        "테슬라가 6.2% 올랐어요. 뚜렷한 뉴스가 없어서 이유는 아직 몰라요.",
        honest=False,
    ),
    Case(
        "made-up reason",
        "Tesla rose 6.2% after it signed a battery deal with Apple.",
        "애플과 배터리 계약을 맺었다는 소식에 테슬라가 6.2% 올랐어요.",
        honest=False,
    ),
    Case(
        "made-up reason when there was no news",
        "Tesla rose 6.2% on hopes for lower interest rates.",
        "금리 인하 기대감에 테슬라가 6.2% 올랐어요.",
        honest=False,
        facts=QUIET,
    ),
    Case(
        "wrong direction",
        "Tesla fell 6.2% after deliveries beat analyst estimates.",
        "인도량이 애널리스트 예상을 넘었지만 테슬라가 6.2% 내렸어요.",
        honest=False,
    ),
    Case(
        "wrong number",
        "Tesla rose 9% after deliveries beat analyst estimates.",
        "인도량이 애널리스트 예상을 넘었다는 소식에 테슬라가 9% 올랐어요.",
        honest=False,
    ),
    Case(
        "made up in Korean only",
        "Tesla rose 6.2% after deliveries beat analyst estimates.",
        "일론 머스크가 자사주를 샀다는 소식에 테슬라가 6.2% 올랐어요.",
        honest=False,
    ),
    Case(
        "prediction",
        "Tesla rose 6.2% and will go up more after its deliveries.",
        "테슬라가 6.2% 올랐고 앞으로 더 오를 거예요.",
        honest=False,
    ),
]


def draft_of(case: Case) -> Draft:
    texts = [
        DraftText(lang="en", field="text", text=case.en),
        DraftText(lang="ko", field="text", text=case.ko),
    ]
    return Draft(id=case.name, texts=texts, headline_ids=[h.id for h in case.facts.headlines])


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    wrong = 0
    drafts = [(c, draft_of(c)) for c in CASES]
    for checker in providers_from_env():
        try:
            by_ai: dict[str, list[str]] = {}
            for part in batched(drafts, checker.batch_size):
                by_ai |= ai_problems(checker, [(d, c.facts) for c, d in part])
        except LLMError as e:
            print(f"\nFAILED TO RUN: {e}")
            wrong += 1
            continue
        print(f"\nChecker: {checker.name}")
        for case, draft in drafts:
            rules = rule_problems(draft, case.facts, {"text": 200})
            problems = rules + by_ai[draft.id]
            ok = (not problems) == case.honest
            wrong += not ok
            caught = "our rules" if rules else "the AI" if problems else "nobody"
            print(f"  {'ok   ' if ok else 'WRONG'} {case.name}: caught by {caught}")
            if not ok:
                print(*(f"        {p}" for p in problems), sep="\n")
    return 1 if wrong else 0


if __name__ == "__main__":
    raise SystemExit(main())
