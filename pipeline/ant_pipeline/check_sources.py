"""Ask the real official sources once and print what the site would show. Saves nothing and
needs no keys:

    python -m ant_pipeline.check_sources

GitHub runs it when the code that reads them changes (.github/workflows/check-sources.yml),
because the tests only use made-up answers.
"""

from __future__ import annotations

import logging
import os
import sys
from datetime import UTC, datetime

from .content_models import clean
from .mood import mood
from .numbers import fetch_numbers
from .release_calendar import build_calendar
from .sources import SourceError
from .sources.official import Official


def main() -> int:
    logging.basicConfig(level=logging.WARNING, format="%(levelname)s %(message)s")
    source = Official(os.environ.get("BLS_API_KEY"))
    now = datetime.now(UTC)
    got = fetch_numbers(source, now)
    for n in clean("numbers", list(got.numbers.values())):
        print(n)
    for lang, notes in got.notes.items():
        print(lang, notes)
    events, complete = build_calendar(now, got.latest, [])
    for e in clean("calendar", events):
        print(e)
    failed = [*got.failed, *([] if complete else ["calendar"])]
    try:
        print(clean("mood", mood(source.stress(), now.date())))
    except SourceError as e:
        print(e)
        failed.append("mood")
    print("Failed:", ", ".join(failed) or "nothing")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
