"""The two AI providers, behind one small interface.

Two different companies on purpose: the one that did not write a text checks it.
"""

from __future__ import annotations

import os
from typing import Any, Protocol

import httpx
from pydantic import BaseModel, ValidationError

TIMEOUT_SECONDS = 90


class LLMError(Exception):
    """The provider failed or its answer was not the JSON we asked for."""


class LLM(Protocol):
    @property
    def name(self) -> str: ...

    def ask[T: BaseModel](self, system: str, user: str, answer: type[T]) -> T: ...


class _HttpLLM:
    provider: str

    def __init__(self, api_key: str, model: str, client: httpx.Client | None = None) -> None:
        self._key = api_key
        self._model = model
        self._client = client or httpx.Client(timeout=TIMEOUT_SECONDS)

    @property
    def name(self) -> str:
        return f"{self.provider}/{self._model}"

    def ask[T: BaseModel](self, system: str, user: str, answer: type[T]) -> T:
        try:
            text = self._complete(system, user, answer.model_json_schema())
            return answer.model_validate_json(text)
        except httpx.HTTPStatusError as e:
            raise LLMError(f"{self.name}: HTTP {e.response.status_code}") from e
        except httpx.HTTPError as e:
            raise LLMError(f"{self.name}: {type(e).__name__}") from e
        except (KeyError, IndexError, TypeError, ValueError, ValidationError) as e:
            raise LLMError(f"{self.name}: unusable answer ({type(e).__name__})") from e

    def _complete(self, system: str, user: str, schema: dict[str, Any]) -> str:
        raise NotImplementedError

    def _post(self, url: str, headers: dict[str, str], body: dict[str, Any]) -> Any:
        res = self._client.post(url, headers=headers, json=body)
        res.raise_for_status()
        return res.json()


class Gemini(_HttpLLM):
    """https://ai.google.dev/gemini-api/docs/generate-content/structured-output"""

    provider = "gemini"

    def _complete(self, system: str, user: str, schema: dict[str, Any]) -> str:
        data = self._post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{self._model}:generateContent",
            {"x-goog-api-key": self._key},
            {
                "systemInstruction": {"parts": [{"text": system}]},
                "contents": [{"role": "user", "parts": [{"text": user}]}],
                "generationConfig": {
                    "temperature": 0,
                    "responseFormat": {"text": {"mimeType": "APPLICATION_JSON", "schema": schema}},
                },
            },
        )
        parts = data["candidates"][0]["content"]["parts"]
        return "".join(p["text"] for p in parts if not p.get("thought"))


class Groq(_HttpLLM):
    """https://console.groq.com/docs/structured-outputs"""

    provider = "groq"

    def _complete(self, system: str, user: str, schema: dict[str, Any]) -> str:
        data = self._post(
            "https://api.groq.com/openai/v1/chat/completions",
            {"Authorization": f"Bearer {self._key}"},
            {
                "model": self._model,
                "temperature": 0,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
                "response_format": {
                    "type": "json_schema",
                    "json_schema": {"name": "answer", "strict": True, "schema": schema},
                },
            },
        )
        return str(data["choices"][0]["message"]["content"])


def providers_from_env() -> list[LLM]:
    """Gemini writes and Groq checks; if Gemini is down they swap."""
    return [
        Gemini(os.environ["GEMINI_API_KEY"], os.environ.get("GEMINI_MODEL") or "gemini-3.8-flash"),
        Groq(os.environ["GROQ_API_KEY"], os.environ.get("GROQ_MODEL") or "openai/gpt-oss-120b"),
    ]
