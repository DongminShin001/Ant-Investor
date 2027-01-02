"""Whole runs with made-up providers: what is published, and what happens when parts fail."""

import json
from collections.abc import Iterable, Sequence
from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from typing import Any

import pytest
from pydantic import BaseModel
from test_explain import FakeLLM
from test_signals import make_bars

from ant_pipeline.content_map import MadeBy, load_content_map
from ant_pipeline.content_models import CompanyReport, Filing, JobKey
from ant_pipeline.coverage import STOCKS
from ant_pipeline.explain import DraftBatch
from ant_pipeline.llm import LLM
from ant_pipeline.mood import mood
from ant_pipeline.numbers import CORE_CPI, CPI, PAYROLLS, UNEMPLOYMENT
from ant_pipeline.run import Sources, run
from ant_pipeline.sources import Article, Bar, RateRange, Series, SourceError, StressDay
from ant_pipeline.status import job_in
from ant_pipeline.store import Locale, MemoryStore, make_row

NIGHT = datetime(2026, 12, 28, 22, 17, tzinfo=UTC)
RETRY = datetime(2026, 12, 29, 1, 17, tzinfo=UTC)
DAY = date(2026, 12, 28)


def stress_days(last: date) -> list[StressDay]:
    """Five years that get calmer by the day, then a jump back to the middle."""
    totals = [1 - i / 1000 for i in range(1800)]
    totals[-1] = totals[900]
    zero = dict.fromkeys(["stocks", "safeAssets", "funding", "swings"], 0.0)
    return [
        StressDay(last - timedelta(days=1799 - i), t, {"credit": t, **zero})
        for i, t in enumerate(totals)
    ]


class World:
    """Every provider at once. `down` names what fails: tickers, "bls", "news", "sec:TSLA",
    "report:TSLA"."""

    def __init__(
        self,
        day: date = DAY,
        down: Iterable[str] = (),
        jump: float = 1.062,
        titles: Iterable[str] = (),
    ) -> None:
        self.day = day
        self.down = set(down)
        self.jump = jump
        self.titles = list(titles)
        self.asked: list[str] = []

    def _ask(self, name: str) -> None:
        self.asked.append(name)
        if name in self.down:
            raise SourceError(f"{name} is down")

    def daily(self, symbol: str, days: int) -> list[Bar]:
        self._ask(symbol)
        closes = [100 + i * 0.1 for i in range(400)]
        closes[-1] = closes[-2] * (self.jump if symbol in ("TSLA", "NVDA") else 1.002)
        return make_bars(self.day, closes)[-days:]

    def monthly(
        self, series_ids: Sequence[str], first_year: int, last_year: int
    ) -> dict[str, Series]:
        self._ask("bls")
        months = [date(y, m, 1) for y in (2025, 2026) for m in range(1, 13)][:23]  # to November
        return {
            CPI: [(m, 100 * 1.0025**i) for i, m in enumerate(months)],
            CORE_CPI: [(m, 100 * 1.002**i) for i, m in enumerate(months)],
            UNEMPLOYMENT: [(m, 4.0 + i / 100) for i, m in enumerate(months)],
            PAYROLLS: [(m, 150000 + 120 * i) for i, m in enumerate(months)],
        }

    def fed_range(self, start: date, end: date) -> list[RateRange]:
        self._ask("fed")
        cut = date(2026, 12, 10)
        days = [self.day - timedelta(days=i) for i in range(60, 0, -1)]
        return [RateRange(d, 3.5, 3.75) if d >= cut else RateRange(d, 3.75, 4.0) for d in days]

    def ten_year(self, today: date) -> Series:
        self._ask("t10")
        return [(self.day - timedelta(days=1), 4.1), (self.day, 4.12)]

    def won_per_dollar(self) -> Series:
        self._ask("won")
        return [(date(2026, 12, 17), 1460.2), (date(2026, 12, 18), 1455.4)]

    def stress(self) -> list[StressDay]:
        self._ask("stress")
        return stress_days(self.day)

    def articles(self, start: datetime, end: datetime) -> list[Article]:
        self._ask("news")
        titles = ["Tesla deliveries beat estimates", *self.titles]
        return [Article(t, "Reuters", f"https://reuters.com/{t[:3]}", end) for t in titles]

    def latest(self, ticker: str, cik: int) -> list[Filing]:
        self._ask(f"sec:{ticker}")
        filed = datetime(2026, 12, 28, 12, tzinfo=UTC)
        url = f"https://www.sec.gov/Archives/edgar/data/{cik}/1/x.htm"
        items = ["2.02"] if ticker == "NVDA" else ["5.07"]
        return [Filing(form="8-K", items=items, filed_at=filed, url=url)]

    def report(self, ticker: str, cik: int, today: date) -> CompanyReport:
        self._ask(f"report:{ticker}")
        return CompanyReport(
            period_end=date(2026, 9, 30),
            filed_at=date(2026, 10, 25),
            form="10-Q",
            url=f"https://www.sec.gov/Archives/edgar/data/{cik}/1/x-index.htm",
            revenue=120,
            revenue_before=100,
            operating_income=12,
            owed=20,
            owed_is_everything=False,
            equity=10,
        )


def sources(world: World, ai: list[LLM] | None = None) -> Sources:
    return Sources(prices=world, economy=world, news=world, ai=ai, filings=world, reports=world)


def job(status: dict[str, Any], key: JobKey) -> dict[str, Any]:
    found = job_in(status, key)
    assert found is not None
    return found


def got(store: MemoryStore, key: str, item: str = "", locale: Locale = "all") -> Any:
    return store.get(key, item, locale)


def writers() -> list[LLM]:
    return [FakeLLM("google/a"), FakeLLM("openai/b")]


def test_a_good_night_without_ai_keys() -> None:
    store = MemoryStore()
    status = run(store, sources(World()), NIGHT)
    assert {j["key"]: j["state"] for j in status["jobs"]} == {
        "prices": "ok",
        "market": "ok",
        "numbers": "ok",
        "news": "ok",
        "filings": "ok",
        "health": "ok",
        "why": "off",
    }
    assert status["problems"] == []

    published = {key for key, _, _ in store.rows}
    not_yet = {"stockValue", "accuracyWeeks"}
    ours = {k for k, p in load_content_map().items() if p.made_by not in (MadeBy.AI, MadeBy.PERSON)}
    assert published == ours - not_yet

    for s in STOCKS:
        assert ("stockPrices", s.ticker, "all") in store.rows
    move = got(store, "stockMoveType", "TSLA", "all")[0]
    assert move["time"] == "2026-12-28" and move["changePct"] == pytest.approx(6.2)
    assert "short" not in {c["key"] for c in move["checks"]}
    assert [i["key"] for i in got(store, "indices")] == ["spy", "qqq", "dia", "iwm"]
    numbers = {n["key"]: n for n in got(store, "numbers", "", "all")}
    assert (numbers["cpi"]["value"], numbers["cpi"]["previous"]) == ("3.0%", "3.0%")
    assert numbers["cpi"]["next"] == "2027-01-13T08:30:00-05:00"
    assert (numbers["payrolls"]["value"], numbers["payrolls"]["event"]) == ("+120K", "jobs")
    assert numbers["fed"]["value"] == "3.50–3.75%"
    assert numbers["fed"]["next"] == "2027-01-27T14:00:00-05:00"
    assert "2026년 12월" in got(store, "numberNotes", "", "ko")["fed"]
    assert "December 18" in got(store, "numberNotes", "", "en")["usdkrw"]


def test_the_calendar_has_every_report_and_only_that_releases_results() -> None:
    store = MemoryStore()
    run(store, sources(World()), NIGHT)
    events = got(store, "calendar")
    assert [e["key"] for e in events] == ["jobs", "cpi", "retail", "fed", "gdp", "spending"]
    by_key = {e["key"]: e for e in events}
    assert by_key["fed"]["last"] == {
        "date": "2026-12-09T14:00:00-05:00",
        "results": [{"number": "fed", "value": "3.50–3.75%", "before": "3.75–4.00%"}],
    }
    assert [r["number"] for r in by_key["cpi"]["last"]["results"]] == ["cpi", "coreCpi"]
    assert by_key["gdp"]["last"]["results"] == []

    # The provider is down for a night: the result stays, and /status says what is old.
    status = run(store, sources(World(down={"bls"})), RETRY)
    assert {"cpi", "coreCpi", "jobs", "payrolls"} == set(job(status, "numbers")["failed"])
    assert got(store, "calendar") == events

    # After the January report, November's number must not pass for its result.
    late = datetime(2027, 1, 13, 22, 17, tzinfo=UTC)
    run(store, sources(World(day=date(2027, 1, 13))), late)
    cpi = next(e for e in got(store, "calendar") if e["key"] == "cpi")
    assert cpi["last"] == {"date": "2027-01-13T08:30:00-05:00", "results": []}
    assert cpi["next"] == "2027-02-11T08:30:00-05:00"


def test_the_mood_meter() -> None:
    store = MemoryStore()
    run(store, sources(World()), NIGHT)
    found = got(store, "mood")
    assert (found["date"], found["score"], found["weekAgo"]) == ("2026-12-28", 50, 100)
    status = run(store, sources(World(down={"stress"})), RETRY)
    assert job(status, "numbers")["failed"] == ["mood"]
    assert got(store, "mood") == found
    # An index that stopped is not shown as today's mood.
    late = datetime(2027, 1, 13, 22, 17, tzinfo=UTC)
    with pytest.raises(SourceError, match="newest"):
        mood(stress_days(DAY), late.date())


def test_only_what_failed_is_tried_again() -> None:
    store = MemoryStore()
    first = run(store, sources(World(down={"NVDA", "sec:AAPL"})), NIGHT)
    assert (job(first, "prices")["state"], job(first, "prices")["failed"]) == ("partial", ["NVDA"])
    assert job(first, "news")["failed"] == ["AAPL"]
    assert ("stockPrices", "NVDA", "all") not in store.rows
    assert ("stockPrices", "TSLA", "all") in store.rows
    aapl = got(store, "stockMoveType", "AAPL", "all")[0]
    assert "news" not in {c["key"] for c in aapl["checks"]}  # unknown is not "no news"

    world = World()
    second = run(store, sources(world), RETRY)
    assert {"NVDA", "AAPL"} <= set(world.asked) and "TSLA" not in world.asked
    assert job(second, "prices")["state"] == job(second, "news")["state"] == "ok"
    assert [p["job"] for p in second["problems"]] == ["prices", "news", "filings"]
    assert all(p["end"] for p in second["problems"])

    world = World()
    run(store, sources(world), RETRY)
    assert "SPY" not in world.asked and "bls" in world.asked


def test_a_filing_counts_as_news_and_missing_filings_as_unknown() -> None:
    def news_check(store: MemoryStore, ticker: str) -> bool | None:
        checks = got(store, "stockMoveType", ticker)[0]["checks"]
        return next((c["value"] for c in checks if c["key"] == "news"), None)

    store = MemoryStore()
    first = run(store, sources(World(down={"sec:AMD", "sec:TSLA"})), NIGHT)
    assert job(first, "filings")["failed"] == ["AMD", "TSLA"]
    assert job(first, "news")["failed"] == ["AMD", "TSLA"]  # not everything was read
    assert news_check(store, "NVDA") is True
    assert news_check(store, "AAPL") is False  # only a vote result
    assert news_check(store, "TSLA") is True  # it has news anyway
    assert news_check(store, "AMD") is None
    second = run(store, sources(World()), RETRY)
    assert job(second, "filings")["state"] == job(second, "news")["state"] == "ok"
    assert news_check(store, "AMD") is False


def test_a_filing_explains_a_move_when_the_news_is_down() -> None:
    down = {"news"}
    store = MemoryStore()
    world = World(down=down)
    status = run(store, sources(world, writers()), NIGHT)
    assert job(status, "news")["state"] == "failed"
    assert world.asked.count("news") == 1
    assert got(store, "stockWhy", "NVDA", "en")[0]["basis"] == "official"
    assert got(store, "stockWhy", "AAPL", "en") is None  # nothing known, so nothing said
    assert got(store, "stockMoveType", "NVDA")[0]["kind"] == "news"

    says_none = [FakeLLM(n, write=lambda _: "Nvidia rose 6.2% on no clear news.") for n in "ab"]
    store = MemoryStore()
    run(store, sources(World(down=down), [*says_none]), NIGHT)
    assert got(store, "stockWhy", "NVDA", "en") is None


def test_old_prices_are_kept_and_never_called_new() -> None:
    store = MemoryStore()
    run(store, sources(World()), NIGHT)
    before = got(store, "stockPrices", "TSLA", "all")
    # The provider has not published the new day yet.
    next_night = datetime(2026, 12, 29, 22, 17, tzinfo=UTC)
    status = run(store, sources(World(day=DAY)), next_night)
    assert job(status, "prices")["state"] == "failed"
    assert job(status, "prices")["day"] == "2026-12-28"
    assert job(status, "prices")["dueBy"] == "2026-12-30T13:00:00Z"
    assert got(store, "stockPrices", "TSLA", "all") == before


def test_company_health_needs_no_prices_and_keeps_the_last_good_report() -> None:
    store = MemoryStore()
    status = run(store, free(World(down={"report:AMD"})), NIGHT)
    assert (job(status, "health")["state"], job(status, "health")["failed"]) == ("partial", ["AMD"])
    assert got(store, "stockHealth", "AMD") is None
    tesla = got(store, "stockHealth", "TSLA")
    assert [tesla[k]["status"] for k in ("growth", "margin", "debt")] == ["good", "ok", "weak"]
    status = run(store, free(World(down={"report:TSLA"})), RETRY)
    assert got(store, "stockHealth", "TSLA") == tesla
    assert got(store, "stockHealth", "AMD")
    assert job(status, "why")["state"] == "off"


def test_new_and_finance_stocks_have_no_health_and_are_not_a_failure() -> None:
    store = MemoryStore()
    world = World(down={"report:SPCX", "report:ANT"})
    status = run(store, free(world), NIGHT)
    assert job(status, "health")["state"] == "ok"
    assert not {"report:JPM", "report:XOM"} & set(world.asked)
    why = {t["ticker"]: t["noHealth"] for t in got(store, "tickers")}
    assert (why["TSLA"], why["JPM"], why["SPCX"]) == (None, "finance", "new")
    # As soon as its reports are enough, it is shown.
    run(store, free(World()), RETRY)
    assert got(store, "stockHealth", "SPCX")


def test_a_short_price_history_is_normal_only_for_a_new_stock() -> None:
    class Short(World):
        def daily(self, symbol: str, days: int) -> list[Bar]:
            bars = super().daily(symbol, days)
            return bars[-30:] if symbol in ("SPCX", "AMD") else bars

    store = MemoryStore()
    status = run(store, sources(Short(), writers()), NIGHT)
    assert job(status, "prices")["failed"] == ["AMD"]
    assert "SPCX" not in job(status, "why")["failed"]
    assert got(store, "stockPrices", "SPCX") is None
    assert got(store, "stockHeadlines", "SPCX") is not None


def test_a_stock_added_after_a_good_run_is_fetched_at_the_next_one() -> None:
    store = MemoryStore()
    run(store, free(World()), NIGHT)
    kept = [t for t in got(store, "tickers") if t["ticker"] != "IONQ"]
    store.save([make_row("tickers", kept)])
    del store.rows["stockHeadlines", "IONQ", "all"]
    run(store, free(World()), RETRY)
    assert got(store, "stockHeadlines", "IONQ") is not None


def test_the_sample_shows_the_stocks_we_follow() -> None:
    fixture = Path(__file__).parent / "fixtures/sample_content.json"
    rows = json.loads(fixture.read_text("utf-8"))
    sample = next(r["value"] for r in rows if r["key"] == "tickers")
    assert {(t["ticker"], t["sector"], t["noHealth"]) for t in sample} == {
        (s.ticker, s.sector, s.no_health) for s in STOCKS
    }


def test_a_split_error_is_held_until_a_person_allows_it() -> None:
    store = MemoryStore()
    status = run(store, sources(World(jump=0.25)), NIGHT)
    assert job(status, "prices")["failed"] == ["NVDA", "TSLA"]
    status = run(store, sources(World(jump=0.25)), RETRY, allow=["NVDA", "TSLA"])
    assert job(status, "prices")["state"] == "ok"


def test_failed_numbers_keep_their_last_value() -> None:
    store = MemoryStore()
    run(store, sources(World()), NIGHT)
    status = run(store, sources(World(down={"t10", "won"})), RETRY)
    assert job(status, "numbers")["failed"] == ["t10", "usdkrw"]
    assert len(got(store, "numbers", "", "all")) == 7


def test_a_night_without_any_run_is_recorded() -> None:
    store = MemoryStore()
    run(store, sources(World()), NIGHT)
    late = datetime(2026, 12, 31, 22, 17, tzinfo=UTC)
    status = run(store, sources(World(day=date(2026, 12, 31))), late)
    problem = next(p for p in status["problems"] if p["job"] == "prices")
    assert problem["start"] == "2026-12-30T13:00:00Z"
    assert problem["end"] == "2026-12-31T22:17:00Z"


def test_a_crash_is_still_reported() -> None:
    class Broken(MemoryStore):
        def save(self, rows: Any) -> None:
            if any(r.key == "indices" for r in rows):
                raise RuntimeError("boom")
            super().save(rows)

    status = run(Broken(), sources(World()), NIGHT)
    assert job(status, "market")["state"] == job(status, "prices")["state"] == "failed"
    assert job(status, "numbers")["state"] == "ok"


def test_ai_words_are_checked_and_missing_ones_are_reported() -> None:
    store = MemoryStore()
    # The fake writer always cites headline h1, which only Tesla has.
    status = run(store, sources(World(), writers()), NIGHT)
    assert got(store, "stockWhy", "TSLA", "en")[0]["headline"] == "Tesla deliveries beat estimates"
    assert got(store, "stockWhy", "TSLA", "ko")
    why = job(status, "why")
    assert why["state"] == "partial" and "AAPL" in why["failed"]
    assert not {"TSLA", "NVDA"} & set(why["failed"])
    # Nvidia had no news, only a filing.
    assert got(store, "stockWhy", "NVDA", "ko")[0]["basis"] == "official"


def test_ai_starts_as_soon_as_its_keys_exist() -> None:
    store = MemoryStore()
    run(store, sources(World()), NIGHT)
    status = run(store, sources(World(), writers()), RETRY)
    assert got(store, "stockWhy", "TSLA", "en")
    assert job(status, "why")["state"] == "partial"


def test_free_start_without_a_price_licence() -> None:
    store = MemoryStore()
    world = World()
    status = run(store, Sources(prices=None, economy=world, news=world, ai=writers()), NIGHT)
    # The usual fake writer talks about the share price, which is refused here.
    assert {j["key"]: j["state"] for j in status["jobs"]} == {
        "prices": "off",
        "market": "off",
        "numbers": "ok",
        "news": "ok",
        "filings": "off",
        "health": "off",
        "why": "partial",
    }
    free = {k for k, p in load_content_map().items() if not p.needs_prices}
    assert {k for k, _, _ in store.rows} <= free
    tesla = got(store, "stockHeadlines", "TSLA")
    assert [i["title"] for i in tesla["items"]] == ["Tesla deliveries beat estimates"]
    assert got(store, "stockHeadlines", "AAPL") == {"day": "2026-12-28", "items": []}
    # Prices start by themselves once there is a key.
    status = run(store, sources(World()), RETRY)
    assert job(status, "prices")["state"] == "ok"


class Reporter(FakeLLM):
    """Retells the news, in Korean without the share price too."""

    def ask[T: BaseModel](self, system: str, user: str, answer: type[T]) -> T:
        result = super().ask(system, user, answer)
        if isinstance(result, DraftBatch):
            for t in (t for d in result.drafts for t in d.texts if t.lang == "ko"):
                t.text = "테슬라 인도량이 예상보다 많았어요."
        return result


def free(world: World, ai: list[LLM] | None = None) -> Sources:
    return Sources(prices=None, economy=world, news=world, ai=ai, filings=world, reports=world)


def test_news_is_retold_without_prices() -> None:
    def write(item: dict[str, Any]) -> str:
        return "Tesla delivered more cars than expected."

    ai: list[LLM] = [Reporter(n, write=write) for n in ("a/1", "b/2")]
    store = MemoryStore()
    world = World(titles=["Fed keeps rates steady as inflation cools"])
    status = run(store, free(world, ai), NIGHT)
    assert job(status, "why")["state"] == job(status, "news")["state"] == "ok"
    assert got(store, "stockNews", "TSLA", "en")[0]["basis"] == "news"
    assert got(store, "stockNews", "NVDA", "ko")[0]["basis"] == "official"  # only a filing
    assert got(store, "stockNews", "AAPL", "en") is None  # not in the news
    assert got(store, "marketNews", "", "en")["date"] == "2026-12-28"

    # Everything worked, so later runs that night do not pay for it again.
    world = World()
    run(store, free(world, ai), RETRY)
    assert "news" not in world.asked


def test_unread_news_without_prices_is_a_problem_and_tried_again() -> None:
    store = MemoryStore()
    status = run(store, free(World(down={"news"})), NIGHT)
    assert job(status, "news")["state"] == "failed"
    assert got(store, "stockHeadlines", "TSLA") is None
    status = run(store, free(World()), RETRY)
    assert job(status, "news")["state"] == "ok"
    assert got(store, "stockHeadlines", "TSLA")["items"]


def test_headlines_that_explain_nothing_do_not_make_a_move_news_driven() -> None:
    class Honest(FakeLLM):
        """Finds no reason in any headline."""

        def ask[T: BaseModel](self, system: str, user: str, answer: type[T]) -> T:
            result = super().ask(system, user, answer)
            if isinstance(result, DraftBatch):
                for d in result.drafts:
                    d.headline_ids = []
                    for t in d.texts:
                        t.text = "We don't know why." if t.lang == "en" else "이유는 아직 몰라요."
            return result

    store = MemoryStore()
    run(store, sources(World()), NIGHT)
    before = got(store, "stockMoveType", "TSLA")[0]
    assert (before["kind"], before["scope"]) == ("news", "stock")
    ai: list[LLM] = [Honest(n) for n in ("a/1", "b/2")]
    run(store, sources(World(), ai), RETRY)
    assert got(store, "stockWhy", "TSLA", "en")[0]["basis"] == "none"
    assert got(store, "stockMoveType", "TSLA")[0]["kind"] != "news"


def test_without_a_source_the_economic_numbers_are_off_and_the_rest_runs() -> None:
    world = World()
    store = MemoryStore()
    status = run(store, Sources(prices=None, news=world, ai=None), NIGHT)
    assert job(status, "numbers")["state"] == "off"
    assert job(status, "news")["state"] == "ok"
    assert ("numbers", "", "all") not in store.rows
