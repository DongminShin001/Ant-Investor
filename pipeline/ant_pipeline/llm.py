"""The two AI providers, behind one small interface.

Two different companies on purpose: the one that did not write a text checks it.
"""

from __future__ import annotations

import logging
import os
import time
from collections.abc import Callable, Sequence
from typing import Any, ClassVar, Protocol

import httpx
from pydantic import BaseModel, ValidationError

from .batching import DEFAULT_BATCH_SIZE

log = logging.getLogger(__name__)
TIMEOUT_SECONDS = 180  # twenty stocks in two languages in one answer
TRIES = 4
LONGEST_WAIT = 90.0
"""Seconds. A limit per minute is over by then. A longer wait means the day's limit is used up."""


class LLMError(Exception):
    """The provider failed or its answer was not the JSON we asked for."""


class Refused(LLMError):
    """The provider will not answer this account, so asking again will not help today."""


class Unusable(LLMError):
    """It answered, but not with the JSON we asked for, often because the answer was cut off."""


class LLM(Protocol):
    @property
    def name(self) -> str: ...

    @property
    def batch_size(self) -> int:
        """Most items it can take in one call."""
        ...

    def ask[T: BaseModel](self, system: str, user: str, answer: type[T]) -> T: ...


class _HttpLLM:
    provider: str
    batch_size: ClassVar[int] = DEFAULT_BATCH_SIZE
    tries: ClassVar[int] = TRIES

    def __init__(
        self,
        api_key: str,
        model: str,
        client: httpx.Client | None = None,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        self._key = api_key
        self._model = model
        self._client = client or httpx.Client(timeout=TIMEOUT_SECONDS)
        self._sleep = sleep

    @property
    def name(self) -> str:
        return f"{self.provider}/{self._model}"

    def ask[T: BaseModel](self, system: str, user: str, answer: type[T]) -> T:
        try:
            text = self._complete(system, user, answer.model_json_schema())
            return answer.model_validate_json(text)
        except httpx.HTTPStatusError as e:
            status = e.response.status_code
            kind = Refused if status in (400, 401, 402, 403, 404) else LLMError
            raise kind(f"{self.name}: HTTP {status}{_reason(e.response)}") from e
        except httpx.HTTPError as e:
            raise LLMError(f"{self.name}: {type(e).__name__}") from e
        except (KeyError, IndexError, TypeError, ValueError, ValidationError) as e:
            raise Unusable(f"{self.name}: unusable answer ({type(e).__name__})") from e

    def _complete(self, system: str, user: str, schema: dict[str, Any]) -> str:
        raise NotImplementedError

    def _post(self, url: str, headers: dict[str, str], body: dict[str, Any]) -> Any:
        for attempt in range(1, self.tries + 1):
            res = self._client.post(url, headers=headers, json=body)
            busy = res.status_code == 429 or res.status_code >= 500
            wait = _seconds(res.headers.get("retry-after")) or 15.0 * attempt
            if not busy or attempt == self.tries or wait > LONGEST_WAIT:
                break
            why = f"HTTP {res.status_code}{_reason(res)}"
            log.info("%s: %s, waiting %.0f s", self.name, why, wait)
            self._sleep(wait)
        res.raise_for_status()
        return res.json()


def _reason(res: httpx.Response) -> str:
    """The provider's own name for the problem, such as "customer_verification_required"."""
    try:
        kind = res.json()["error"]["type"]
    except (KeyError, TypeError, ValueError):
        return ""
    return f" ({kind})" if isinstance(kind, str) else ""


def _seconds(retry_after: str | None) -> float | None:
    try:
        return float(retry_after or "")
    except ValueError:
        return None  # not sent, or a date


class Gemini(_HttpLLM):
    """https://ai.google.dev/gemini-api/docs/generate-content/structured-output"""

    provider = "google"  # the company, so that no other Google model may check its texts
    tries = 1  # the next model in GEMINI_MODELS is quicker than waiting for this one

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


class Gateway(_HttpLLM):
    """Vercel AI Gateway: one key for models of many companies.
    https://vercel.com/docs/ai-gateway/sdks-and-apis/openai-chat-completions/structured-outputs"""

    # Its models are named "company/model", and the name must show which company answers.
    provider = ""
    # Some of the servers behind it cut answers at 8,192 tokens, and an answer about one stock in
    # two languages can take more than 1,000. The free plan also limits calls, so not one by one.
    batch_size = 5

    @property
    def name(self) -> str:
        return self._model

    def _complete(self, system: str, user: str, schema: dict[str, Any]) -> str:
        data = self._post(
            "https://ai-gateway.vercel.sh/v1/chat/completions",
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
        choice = data["choices"][0]
        if choice.get("finish_reason") == "length":
            raise Unusable(f"{self.name}: the answer was cut off")
        return str(choice["message"]["content"])


class FirstThatAnswers:
    """Models of one company. When one fails, the next one answers and stays in use, because an
    overloaded model is usually still overloaded a minute later."""

    def __init__(self, models: Sequence[LLM]) -> None:
        self._models = list(models)

    @property
    def name(self) -> str:
        """The one in use: after `ask`, the one that answered."""
        return self._models[0].name

    @property
    def batch_size(self) -> int:
        return min(m.batch_size for m in self._models)

    def ask[T: BaseModel](self, system: str, user: str, answer: type[T]) -> T:
        errors: list[str] = []
        for _ in self._models:
            try:
                return self._models[0].ask(system, user, answer)
            except LLMError as e:
                log.warning("%s", e)
                errors.append(str(e))
                self._models.append(self._models.pop(0))
        raise LLMError("; ".join(errors))


# Best first, all in Google's free tier (https://ai.google.dev/gemini-api/docs/pricing). The newest
# one is often overloaded for free users, so it can't be the only one.
GEMINI_MODELS = ("gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite")


def has_ai_keys() -> bool:
    return bool(os.environ.get("GEMINI_API_KEY") and os.environ.get("AI_GATEWAY_API_KEY"))


def providers_from_env() -> list[LLM]:
    """Gemini writes and OpenAI's open model checks; if Gemini is down they swap."""
    key = os.environ["GEMINI_API_KEY"]
    first = os.environ.get("GEMINI_MODEL") or GEMINI_MODELS[0]
    return [
        FirstThatAnswers([Gemini(key, m) for m in dict.fromkeys((first, *GEMINI_MODELS))]),
        Gateway(
            os.environ["AI_GATEWAY_API_KEY"],
            # Must be in the gateway's free tier: vercel.com/ai-gateway/models?freeTier=true
            os.environ.get("AI_GATEWAY_MODEL") or "openai/gpt-oss-120b",
        ),
    ]
