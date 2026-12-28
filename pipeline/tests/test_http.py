"""What we send to the providers and to Supabase, without any network."""

import json

import httpx
import pytest
from pydantic import BaseModel, ConfigDict

from ant_pipeline.llm import Gemini, Groq, LLMError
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
GROQ_OK = {"choices": [{"message": {"content": '{"ok": true}'}}]}


def test_gemini() -> None:
    seen: list[httpx.Request] = []
    llm = Gemini("k", "m", client(httpx.Response(200, json=GEMINI_OK), seen))
    assert llm.ask("sys", "user", Answer).ok
    assert seen[0].headers["x-goog-api-key"] == "k"
    assert "k" not in str(seen[0].url.query)
    schema = json.loads(seen[0].content)["generationConfig"]["responseFormat"]["text"]["schema"]
    assert schema["additionalProperties"] is False


def test_groq() -> None:
    seen: list[httpx.Request] = []
    llm = Groq("k", "m", client(httpx.Response(200, json=GROQ_OK), seen))
    assert llm.ask("sys", "user", Answer).ok
    assert json.loads(seen[0].content)["response_format"]["json_schema"]["strict"] is True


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
        Gemini("k", "m", client(response, [])).ask("sys", "user", Answer)


def test_supabase_save_is_one_request() -> None:
    seen: list[httpx.Request] = []
    store = SupabaseStore(
        "https://x.supabase.co/", "sb_secret_1", client(httpx.Response(201), seen)
    )
    store.save([Row("moodScore", "", "all", 5), Row("yearMove", "", "all", {})])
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
