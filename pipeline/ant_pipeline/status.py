"""The public record of how each job is doing: what /status on the site shows.

It is saved after every run, also when everything failed. If the whole pipeline or the
database is down, nothing new arrives, and the page itself notices that `dueBy` has passed.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from typing import Any, Literal

from .content_models import JobKey
from .market_calendar import due_after

JOBS: tuple[JobKey, ...] = ("prices", "market", "numbers", "news", "filings", "health", "why")
KEEP_PROBLEMS = timedelta(days=90)
State = Literal["ok", "partial", "failed", "off"]


@dataclass
class Outcome:
    """What one job did in this run."""

    state: State
    failed: list[str] = field(default_factory=list)
    """Which parts are not up to date, e.g. tickers."""

    @staticmethod
    def of(parts: list[str], failed: list[str]) -> Outcome:
        if not failed:
            return Outcome("ok")
        return Outcome("failed" if set(parts) <= set(failed) else "partial", sorted(set(failed)))


def job_in(status: dict[str, Any] | None, key: JobKey) -> dict[str, Any] | None:
    return next((j for j in (status or {}).get("jobs", []) if j["key"] == key), None)


def _time(text: str) -> datetime:
    return datetime.fromisoformat(text)


def update_status(
    old: dict[str, Any] | None, outcomes: dict[JobKey, Outcome], day: date, now: datetime
) -> dict[str, Any]:
    """The new value of `dataStatus`. Jobs without an outcome did not run and stay as they were."""
    problems = [dict(p) for p in (old or {}).get("problems", [])]
    jobs = []
    for key in JOBS:
        before = job_in(old, key)
        outcome = outcomes.get(key)
        if outcome is None:
            if before:
                jobs.append(before)
            continue
        if outcome.state == "off":
            jobs.append(
                {
                    "key": key,
                    "state": "off",
                    "lastTry": now,
                    "lastSuccess": before["lastSuccess"] if before else None,
                    "day": before["day"] if before else None,
                    "dueBy": None,
                    "failed": [],
                }
            )
            continue

        running = next((p for p in problems if p["job"] == key and p["end"] is None), None)
        due = before["dueBy"] if before else None
        if due and _time(due) < now and running is None:
            # Nothing ran in time (e.g. the schedule was down), so nobody wrote it down then.
            running = {"job": key, "start": due, "end": None, "failed": []}
            problems.append(running)
        good = outcome.state == "ok"
        if good and running:
            running["end"] = now
        elif not good and running:
            running["failed"] = outcome.failed
        elif not good:
            problems.append({"job": key, "start": now, "end": None, "failed": outcome.failed})

        some = outcome.state != "failed"
        jobs.append(
            {
                "key": key,
                "state": outcome.state,
                "lastTry": now,
                "lastSuccess": now if some else before["lastSuccess"] if before else None,
                "day": day if some else before["day"] if before else None,
                "dueBy": due_after(day) if good else due,
                "failed": outcome.failed,
            }
        )
    recent = [p for p in problems if p["end"] is None or _aware(p["end"]) > now - KEEP_PROBLEMS]
    recent.sort(key=lambda p: _aware(p["start"]), reverse=True)
    return {"jobs": jobs, "problems": recent}


def _aware(value: datetime | str) -> datetime:
    return value if isinstance(value, datetime) else _time(value)
