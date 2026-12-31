import pytest

from ant_pipeline.check_eval import CASES, FACTS, draft_of
from ant_pipeline.fact_check import Draft, DraftText, rule_problems


def draft(en: str, ko: str = "테슬라가 올랐어요.", ids: list[str] | None = None) -> Draft:
    texts = [
        DraftText(lang="en", field="text", text=en),
        DraftText(lang="ko", field="text", text=ko),
    ]
    return Draft(id="x", texts=texts, headline_ids=["h1"] if ids is None else ids)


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
        (draft("Tesla fell on a 200억 달러 deal."), "Korean words"),
        (draft("Tesla rose on hopes for lower rates.", ids=[]), "must say that the reason"),
    ],
)
def test_bad_text_is_caught(bad: Draft, reason: str) -> None:
    assert reason in " ".join(problems(bad))


def test_missing_language_is_caught() -> None:
    only_en = Draft(id="x", texts=[DraftText(lang="en", field="text", text="Up.")], headline_ids=[])
    assert problems(only_en)


def money(title: str, en: str, ko: str) -> list[str]:
    headline = FACTS.headlines[0].model_copy(update={"title": title})
    facts = FACTS.model_copy(update={"headlines": [headline]})
    return rule_problems(draft(en, ko), facts, {"text": 120})


@pytest.mark.parametrize(
    ("title", "en", "ko"),
    [
        ("Adobe to buy Figma for $20 billion", "A $20 billion deal.", "200억 달러 거래예요."),
        ("Adobe to buy Figma for $20B", "A $20 billion deal.", "200억 달러 거래예요."),
        ("Oracle sees $144 billion", "It sees $144 billion.", "1,440억 달러를 예상해요."),
        ("Sales hit $1.44 billion", "Sales were $1.44B.", "매출은 14억 4천만 달러예요."),
        ("Firm cuts 12,000 jobs", "It cuts 12,000 jobs.", "일자리 1만 2천 개를 줄여요."),
        ("Value passes $1.5 trillion", "Now $1.5 trillion.", "이제 1조 5000억 달러예요."),
    ],
)
def test_amounts_may_be_written_the_korean_way(title: str, en: str, ko: str) -> None:
    assert money(title, en, ko) == []


@pytest.mark.parametrize(
    ("en", "ko", "wrong"),
    [
        ("A $20 million deal.", "200억 달러 거래예요.", "en.text uses the amount 20 million"),
        ("A $20 billion deal.", "20억 달러 거래예요.", "ko.text uses the amount 20억"),
        ("A $20 billion deal.", "2조 달러 거래예요.", "ko.text uses the amount 2조"),
    ],
)
def test_an_amount_with_the_wrong_size_is_caught(en: str, ko: str, wrong: str) -> None:
    assert wrong in " ".join(money("Adobe to buy Figma for $20 billion", en, ko))


def test_a_word_that_starts_like_a_unit_is_not_one() -> None:
    assert problems(draft("The S&P 500 fell.", "S&P 500 조정이 왔어요.")) == []


def test_covid_19_is_a_name_and_not_a_number() -> None:
    assert problems(draft("Tesla rose after Covid-19 news.", "코로나19 소식에 올랐어요.")) == []
    assert problems(draft("Tesla opened 19 stores."))


def test_without_a_headline_only_an_honest_unknown_or_the_market_passes() -> None:
    honest = draft("Tesla rose. We don't know why.", "테슬라가 올랐어요. 이유는 아직 몰라요.", [])
    assert problems(honest) == []
    market = FACTS.model_copy(update={"scope": "market"})
    with_market = draft("The whole market rose.", "시장 전체가 올랐어요.", [])
    assert rule_problems(with_market, market, {"text": 120}) == []


def test_the_day_may_be_written_as_people_say_it() -> None:
    assert problems(draft("Tesla rose on December 22, 2026.", "12월 22일에 올랐어요.")) == []
    assert problems(draft("Tesla rose on December 23."))
    assert problems(draft("Tesla rose.", "11월 22일에 올랐어요."))
