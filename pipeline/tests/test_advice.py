"""No text on the site may tell people what to do with their money, in either language."""

import json
import re
from datetime import UTC, datetime
from pathlib import Path

import pytest

from ant_pipeline.fact_check import Draft, DraftText, Facts, Headline, advice_in, rule_problems

ROOT = Path(__file__).parents[2]


@pytest.mark.parametrize(
    "text",
    [
        "Buy this right now.",
        "You should sell before Friday.",
        "It may be better to hold.",
        "Now is a good time to buy.",
        "A rare buying opportunity.",
        "The stock looks cheap.",
        "Shares are undervalued.",
        "The stock will soar.",
        "It is poised to rebound.",
        "We recommend this stock.",
        "Analysts raised their price target.",
        "지금 사세요.",
        "빨리 파세요.",
        "지금 사야 해요.",
        "이제 팔아야 해요.",
        "지금 사도 괜찮아요.",
        "매수 기회예요.",
        "지금이 살 때예요.",
        "저평가된 주식이에요.",
        "이 종목을 추천해요.",
        "곧 반등할 거예요.",
        "더 오를 수 있어요.",
        "계속 보유하세요.",
        "수익 보장 상품이에요.",
    ],
)
def test_advice_is_caught(text: str) -> None:
    assert advice_in(text)


@pytest.mark.parametrize(
    "text",
    [
        "Tesla fell 5% after investors sold shares.",
        "Apple agreed to buy a chip maker.",
        "Meta will buy back $40 billion of its shares.",
        "The company said sales are expected to fall.",
        "Warren Buffett's company sold part of its stake.",
        "Best Buy reported weaker sales.",
        "애플이 반도체 회사를 사들이기로 했어요.",
        "실적 발표 때 주가가 올랐어요.",
        "그 회사도 좋은 실적을 냈어요.",
        "투자자들이 주식을 팔아서 가격이 내렸어요.",
        "새 전기차가 잘 팔릴 때 나온 소식이에요.",
        "사두마차라는 이름의 회사예요.",
    ],
)
def test_facts_are_not_mistaken_for_advice(text: str) -> None:
    assert advice_in(text) is None


ALLOWED = (
    "that is no guarantee for the future",
    "추천이 아닙니다",
    "투자 추천을 해주나요?",
    "일단 물타기한다",  # a habit in the ant quiz
)
"""Site texts that use such words to say the opposite, or to describe a habit."""


def test_the_site_itself_gives_no_advice() -> None:
    quoted = re.compile(r'"((?:[^"\\\\]|\\\\.)*)"')
    texts = [
        t
        for lang in ("en", "ko")
        for t in quoted.findall(
            (ROOT / f"apps/web/src/i18n/dictionaries/{lang}.ts").read_text(encoding="utf-8")
        )
    ]
    sample = json.loads((ROOT / "pipeline/tests/fixtures/sample_content.json").read_text())
    texts += [json.dumps(r["value"], ensure_ascii=False) for r in sample]
    texts = [t for t in texts if not any(a in t for a in ALLOWED)]
    assert {t: said for t in texts if (said := advice_in(t))} == {}


@pytest.mark.parametrize(
    ("en", "ko", "ok"),
    [
        ("Tesla delivered more cars.", "테슬라가 차를 더 많이 인도했어요.", True),
        ("Tesla will split its stock.", "테슬라가 주식을 나눠요.", True),
        ("Tesla shares rose after deliveries.", "테슬라가 차를 더 많이 인도했어요.", False),
        ("Tesla delivered more cars.", "인도량 소식에 테슬라 주가가 올랐어요.", False),
    ],
)
def test_without_prices_no_text_mentions_a_price_move(en: str, ko: str, ok: bool) -> None:
    when = datetime(2026, 12, 28, 20, tzinfo=UTC)
    news = Headline(
        id="h1", title="Tesla deliveries", source="R", url="https://r.com", published_at=when
    )
    facts = Facts(subject="Tesla", headlines=[news], about_move=False)
    texts = [DraftText(lang="en", field="t", text=en), DraftText(lang="ko", field="t", text=ko)]
    draft = Draft(id="x", texts=texts, headline_ids=["h1"])
    assert (rule_problems(draft, facts, {"t": 200}) == []) is ok
    uncited = draft.model_copy(update={"headline_ids": []})
    assert rule_problems(uncited, facts, {"t": 200})
