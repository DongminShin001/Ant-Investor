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
