"""What we send to the providers and to Supabase, without any network."""

import json

import httpx
import pytest
from pydantic import BaseModel, ConfigDict

from ant_pipeline.llm import (
    FirstThatAnswers,
    Gateway,
    Gemini,
    LLMError,
    Refused,
    Unusable,
    providers_from_env,
)
from ant_pipeline.store import Row, SupabaseStore


class Answer(BaseModel):
    model_config = ConfigDict(extra="forbid")
    ok: bool


def client(response: httpx.Response, seen: list[httpx.Request]) -> httpx.Client:
    def handle(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return response

    return httpx.Client(transport=httpx.MockTransport(handle))


GEMINI_OK = {"candidates": [{"content": {"parts": [{"text": '{"ok": true}'}]}}]}
GATEWAY_OK = {"choices": [{"message": {"content": '{"ok": true}'}}]}


def test_gemini() -> None:
    seen: list[httpx.Request] = []
    llm = Gemini("k", "m", client(httpx.Response(200, json=GEMINI_OK), seen))
    assert llm.ask("sys", "user", Answer).ok
    assert seen[0].headers["x-goog-api-key"] == "k"
    assert "k" not in str(seen[0].url.query)
    schema = json.loads(seen[0].content)["generationConfig"]["responseFormat"]["text"]["schema"]
    assert schema["additionalProperties"] is False


def test_gateway() -> None:
    seen: list[httpx.Request] = []
    llm = Gateway("k", "openai/m", client(httpx.Response(200, json=GATEWAY_OK), seen))
    assert llm.ask("sys", "user", Answer).ok
    assert json.loads(seen[0].content)["response_format"]["json_schema"]["strict"] is True
    assert seen[0].headers["authorization"] == "Bearer k"


def test_an_answer_that_was_cut_off_is_not_used() -> None:
    cut = {"choices": [{"finish_reason": "length", "message": {"content": '{"ok": true}'}}]}
    with pytest.raises(Unusable, match="cut off"):
        Gateway("k", "openai/m", client(httpx.Response(200, json=cut), [])).ask("s", "u", Answer)


def test_a_refusal_says_why() -> None:
    refused = httpx.Response(403, json={"error": {"type": "customer_verification_required"}})
    with pytest.raises(Refused, match=r"HTTP 403 \(customer_verification_required\)"):
        Gateway("k", "openai/m", client(refused, [])).ask("sys", "user", Answer)


def test_the_writer_and_the_checker_are_from_different_companies(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "a")
    monkeypatch.setenv("AI_GATEWAY_API_KEY", "b")
    assert len({p.name.partition("/")[0] for p in providers_from_env()}) == 2
    # A Google model through the gateway is still Google, and explain() refuses that pair.
    monkeypatch.setenv("AI_GATEWAY_MODEL", "google/gemini-3.8-flash")
    assert len({p.name.partition("/")[0] for p in providers_from_env()}) == 1


@pytest.mark.parametrize(
    "response",
    [
        httpx.Response(429),
        httpx.Response(200, json={}),
        httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": "hi"}]}}]}),
    ],
)
def test_bad_answers_become_llm_errors(response: httpx.Response) -> None:
    with pytest.raises(LLMError):
        Gemini("k", "m", client(response, []), sleep=lambda _: None).ask("sys", "user", Answer)


def test_a_limit_per_minute_is_waited_out() -> None:
    answers = [
        httpx.Response(429, headers={"retry-after": "7"}),
        httpx.Response(200, json=GATEWAY_OK),
    ]
    http = httpx.Client(transport=httpx.MockTransport(lambda _: answers.pop(0)))
    waits: list[float] = []
    assert Gateway("k", "openai/m", http, sleep=waits.append).ask("sys", "user", Answer).ok
    assert waits == [7]


def test_an_overloaded_model_hands_over_to_the_next() -> None:
    asked: list[str] = []

    def handle(request: httpx.Request) -> httpx.Response:
        asked.append(request.url.path.rpartition("/")[2].partition(":")[0])
        if asked[-1] == "busy":
            return httpx.Response(503)
        if asked[-1] == "slow":
            raise httpx.ReadTimeout("too slow")
        return httpx.Response(200, json=GEMINI_OK)

    http = httpx.Client(transport=httpx.MockTransport(handle))
    names = ("busy", "slow", "good")
    llm = FirstThatAnswers([Gemini("k", m, http, sleep=lambda _: None) for m in names])
    assert llm.ask("sys", "user", Answer).ok
    assert llm.name == "google/good"
    assert llm.ask("sys", "user", Answer).ok
    assert asked == ["busy", "slow", "good", "good"]  # the good one stays in use


def test_when_no_model_answers_every_reason_is_given() -> None:
    http = client(httpx.Response(503), [])
    llm = FirstThatAnswers([Gemini("k", m, http, sleep=lambda _: None) for m in "ab"])
    with pytest.raises(LLMError, match="google/a: HTTP 503; google/b: HTTP 503"):
        llm.ask("sys", "user", Answer)


def test_a_used_up_day_is_not_waited_for() -> None:
    seen: list[httpx.Request] = []
    http = client(httpx.Response(429, headers={"retry-after": "3600"}), seen)
    with pytest.raises(LLMError):
        Gateway("k", "openai/m", http, sleep=lambda _: pytest.fail("waited")).ask(
            "sys", "user", Answer
        )
    assert len(seen) == 1


@pytest.mark.parametrize(
    ("response", "says"),
    [
        (httpx.Response(200, json=[]), None),
        (httpx.Response(401), "SUPABASE_SECRET_KEY"),
        (httpx.Response(404), "supabase/migrations"),
        (httpx.Response(400), "supabase/migrations"),
    ],
)
def test_wrong_database_settings_are_explained(response: httpx.Response, says: str | None) -> None:
    problem = SupabaseStore("https://x.supabase.co", "k", client(response, [])).problem()
    assert problem is None if says is None else says in (problem or "")


def test_supabase_save_is_one_request() -> None:
    seen: list[httpx.Request] = []
    store = SupabaseStore(
        "https://x.supabase.co/", "sb_secret_1", client(httpx.Response(201), seen)
    )
    store.save([Row("mood", "", "all", 5), Row("yearMove", "", "all", {})])
    assert len(seen) == 1
    assert seen[0].headers["apikey"] == "sb_secret_1"
    assert "authorization" not in seen[0].headers
    assert len(json.loads(seen[0].content)) == 2


@pytest.mark.parametrize(("switch", "price_is_public"), [("", False), ("on", True)])
def test_prices_are_saved_as_private_without_a_licence(
    monkeypatch: pytest.MonkeyPatch, switch: str, price_is_public: bool
) -> None:
    monkeypatch.setenv("SHOW_PRICES", switch)
    seen: list[httpx.Request] = []
    store = SupabaseStore("https://x.supabase.co", "sb_secret_1", client(httpx.Response(201), seen))
    store.save([Row("stockPrices", "NVDA", "all", {}), Row("tickers", "", "all", [])])
    public = {r["key"]: r["is_public"] for r in json.loads(seen[0].content)}
    assert public == {"stockPrices": price_is_public, "tickers": True}


def test_supabase_reads_private_tables_page_by_page(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("ant_pipeline.store._PAGE", 2)
    seen: list[httpx.Request] = []

    def handle(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        start = int(request.url.params["offset"])
        return httpx.Response(200, json=[{"id": i} for i in range(5)][start : start + 2])

    http = httpx.Client(transport=httpx.MockTransport(handle))
    store = SupabaseStore("https://x.supabase.co", "sb_secret_1", http)
    assert [r["id"] for r in store.table_rows("t", {"order": "id"})] == [0, 1, 2, 3, 4]
    assert len(seen) == 3
