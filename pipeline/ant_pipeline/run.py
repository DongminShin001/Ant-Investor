"""One update of the site: fetch, calculate, explain, save. Started by the schedule in
.github/workflows/update-data.yml:

    python -m ant_pipeline.run            what is missing for the last trading day
    python -m ant_pipeline.run --all      everything again

Every part fails on its own: the rest is still published, the failed part keeps its last good
data, /status says so, and the run ends with an error so GitHub emails the owner. Later runs
only try again what failed.
"""

from __future__ import annotations

import argparse
import logging
import os
import sys
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from datetime import UTC, date, datetime
from typing import Any

from .company_news import company_news
from .content_models import Filing, JobKey, clean
from .coverage import (
    FUNDS,
    MARKET,
    MARKET_SUBJECT,
    NEWS_SITES,
    STOCKS,
    Stock,
    is_us_economy,
)
from .explain import NEWS_PROMPT, Request, day_sentence, explain, stock_news, stock_why
from .fact_check import LANGS, VOLUME_FACT, Facts, Headline
from .headlines import choose, news_score, window
from .llm import LLM, providers_from_env
from .market_calendar import last_finished_day
from .mood import mood
from .numbers import ORDER, fetch_numbers
from .release_calendar import build_calendar, next_time
from .signals import (
    KEEP_MOVE_PCT,
    Context,
    big_picture,
    change_pct,
    diagnose,
    health,
    market_pieces,
    volume_ratio,
)
from .sources import Article, Bar, Economy, Filings, News, Prices, Reports, SourceError
from .sources.gdelt import Gdelt
from .sources.official import Official
from .sources.sec import Sec, filing_headlines
from .sources.twelve_data import FREE_CALLS_PER_MINUTE, TwelveData
from .status import Outcome, job_in, update_status
from .store import Row, Store, SupabaseStore, make_row, make_word_rows, publish

log = logging.getLogger(__name__)

HISTORY_DAYS = 800
"""A bit over three years: the chart, the 200-day average and "My index" need it."""
SUSPICIOUS_PCT = 35.0
"""A move this large is more often a badly adjusted split than real. A person must allow it."""
SUSPICIOUS_DAYS = 10
MARKET_NEWS = "market"
CALENDAR, MOOD = "calendar", "mood"


class TooNew(SourceError):
    """Listed too recently for the 200-day average."""


PROBLEMS = (SourceError, ValueError, ArithmeticError)
"""What bad data can cause. Anything else (e.g. the database is down) stops the job."""


@dataclass
class Sources:
    prices: Prices | None
    """None = no price licence: only what is free to show, which is the news, company filings and
    economic numbers. Nothing then says how or why a price moved."""
    news: News
    ai: Sequence[LLM] | None
    """None = no AI keys yet: everything else still works."""
    economy: Economy | None = None
    """None = leave the economic numbers, the calendar and the mood meter out."""
    filings: Filings | None = None
    """None = no contact address for the SEC yet."""
    reports: Reports | None = None
    """The numbers in those filings. None for the same reason."""


@dataclass
class _Run:
    store: Store
    sources: Sources
    now: datetime
    allow: frozenset[str]
    """Tickers whose very large move a person has checked."""
    day: date = field(init=False)
    outcomes: dict[JobKey, Outcome] = field(default_factory=dict)
    filed: dict[str, list[Filing]] = field(default_factory=dict)
    """Filings read in this run. A stock that failed is not in here."""
    articles: list[Article] | None = None
    """All of the day's news in one read. None when it could not be read."""
    traded: dict[str, list[Bar]] = field(default_factory=dict)
    """Prices of the stocks saved in this run."""

    def __post_init__(self) -> None:
        self.day = last_finished_day(self.now)

    # -------------------------------------------------------- fetching

    def fetch(self, symbol: str, days: int) -> list[Bar]:
        if self.sources.prices is None:
            raise SourceError("no price source")
        return [b for b in self.sources.prices.daily(symbol, days) if b.time <= self.day]

    def bars(self, symbol: str) -> list[Bar]:
        """Daily prices up to the last finished day, or an error if they cannot be trusted."""
        bars = self.fetch(symbol, HISTORY_DAYS)
        if not bars or bars[-1].time != self.day:
            raise SourceError(f"{symbol}: no closing price for {self.day} yet")
        if len(bars) < 260:
            raise TooNew(f"{symbol}: only {len(bars)} days of history")
        for b in bars:
            if not 0 < b.low <= min(b.open, b.close) <= max(b.open, b.close) <= b.high:
                raise SourceError(f"{symbol}: impossible prices on {b.time}")
        if bars[-1].volume <= 0:
            raise SourceError(f"{symbol}: no trading volume on {self.day}")
        for i in range(len(bars) - SUSPICIOUS_DAYS, len(bars)):
            pct = change_pct(bars, i)
            if abs(pct) > SUSPICIOUS_PCT and symbol not in self.allow:
                raise SourceError(
                    f"{symbol}: {pct:+.0f}% on {bars[i].time} looks like a split error. "
                    f"If it is real, run again with allow={symbol}"
                )
        return bars

    def read_news(self) -> None:
        try:
            self.articles = self.sources.news.articles(*window(self.day))
        except SourceError as e:
            log.error("News: %s", e)

    def headlines(self, stock: Stock | None, *, for_move: bool = True) -> list[Headline] | None:
        """What may explain a price move, or with `for_move=False` the news in general.
        None when the news could not be read, which must never look like "no news"."""
        if self.articles is None:
            return None

        def moves_market(title: str) -> bool:
            return MARKET_SUBJECT.search(title) is not None

        if for_move:
            return choose(self.articles, stock.is_subject_of if stock else moves_market)
        if stock:
            return company_news(self.articles, stock)
        return choose(self.articles, is_us_economy, news_score, 1)

    def evidence(self, stock: Stock, *, for_move: bool = True) -> tuple[list[Headline], bool]:
        """News and official filings that may explain the move, and whether that is everything:
        if a source could not be read, an empty list does not mean "no news"."""
        news = self.headlines(stock, for_move=for_move)
        known = news or []
        filed = self.filed.get(stock.ticker, [])
        known = known + filing_headlines(stock.name, filed, *window(self.day), len(known) + 1)
        complete = news is not None and stock.ticker not in self.outcomes["filings"].failed
        return known, complete

    # -------------------------------------------------------- jobs

    def filings(self) -> None:
        """Company filings, every run: they are free, and need no prices."""
        if self.sources.filings is None:
            self.outcomes["filings"] = Outcome("off")
            return
        failed: list[str] = []
        for s in STOCKS:
            try:
                found = self.sources.filings.latest(s.ticker, s.cik)
                publish(self.store, "stockFilings", found, item=s.ticker)
            except PROBLEMS as e:
                log.error("Filings: %s", e)
                failed.append(s.ticker)
            else:
                self.filed[s.ticker] = found
        self.outcomes["filings"] = Outcome.of([s.ticker for s in STOCKS], failed)

    def health(self) -> None:
        """How the company itself is doing, from its newest report. Every run, like the filings."""
        if self.sources.reports is None:
            self.outcomes["health"] = Outcome("off")
            return
        failed: list[str] = []
        expected = [s.ticker for s in STOCKS if s.no_health is None]
        for s in STOCKS:
            if s.no_health in ("finance", "noProfitLine"):
                continue
            try:
                report = self.sources.reports.report(s.ticker, s.cik, self.day)
                value = {**report.model_dump(), **health(report)}
                publish(self.store, "stockHealth", value, item=s.ticker)
            except PROBLEMS as e:
                if s.no_health == "new":
                    log.info("Company health, too new: %s", e)
                    continue
                log.error("Company health: %s", e)
                failed.append(s.ticker)
        self.outcomes["health"] = Outcome.of(expected, failed)

    def save_headlines(self, todo: Sequence[Stock], *, market: bool) -> None:
        """The day's headlines with their links. News that could not be read changes nothing."""
        if self.articles is None:
            return
        rows = []
        for stock in [*todo, *([None] if market else [])]:
            items = [
                {"title": h.title, "source": h.source, "url": h.url, "publishedAt": h.published_at}
                for h in self.headlines(stock, for_move=False) or []
            ]
            key, item = ("stockHeadlines", stock.ticker) if stock else ("marketHeadlines", "")
            first = items[0]["title"] if items else "none"
            log.info("Headlines %s: %d, first: %s", item or MARKET_NEWS, len(items), first)
            rows.append(make_row(key, {"day": self.day, "items": items}, item=item))
        self.store.save(rows)

    def numbers(self) -> None:
        """Economic numbers, the calendar and the mood meter, every run."""
        if self.sources.economy is None:
            self.outcomes["numbers"] = Outcome("off")
            return
        got = fetch_numbers(self.sources.economy, self.now)
        failed = list(got.failed)
        # A number that failed keeps its last good value.
        old = {n["key"]: n for n in self.store.get("numbers", "", "all") or []}
        for n in old.values():
            if n.get("event"):
                n["next"] = next_time(n["event"], self.now)
        merged = [m for k in ORDER if (m := got.numbers.get(k) or old.get(k))]
        rows: list[Row] = []
        if got.numbers:
            rows.append(make_row("numbers", merged))
        if got.notes["en"]:
            kept = {lang: self.store.get("numberNotes", "", lang) or {} for lang in LANGS}
            words = {lang: {**kept[lang], **got.notes[lang]} for lang in LANGS}
            rows += make_word_rows("numberNotes", words)

        events, complete = build_calendar(
            self.now, got.latest, self.store.get("calendar", "", "all") or []
        )
        rows.append(make_row("calendar", events))
        if not complete:
            failed.append(CALENDAR)
        try:
            rows.append(make_row("mood", mood(self.sources.economy.stress(), self.now.date())))
        except PROBLEMS as e:
            log.error("Mood: %s", e)
            failed.append(MOOD)
        self.store.save(rows)
        self.outcomes["numbers"] = Outcome.of([*ORDER, CALENDAR, MOOD], failed)

    def market(self) -> dict[str, float]:
        """The four funds and everything calculated from them. Returns each fund's move in %."""
        moves: dict[str, float] = {}
        quotes: list[dict[str, Any]] = []
        failed: list[str] = []
        for key, symbol in FUNDS.items():
            try:
                bars = self.bars(symbol)
                if symbol == MARKET:
                    self.store.save([make_row(k, v) for k, v in market_pieces(bars).items()])
            except PROBLEMS as e:
                log.error("Market: %s", e)
                failed.append(symbol)
                continue
            moves[symbol] = change_pct(bars)
            quotes.append({"key": key, "value": bars[-1].close, "changePct": moves[symbol]})
        if quotes:
            publish(self.store, "indices", quotes)
        self.outcomes["market"] = Outcome.of(list(FUNDS.values()), failed)
        return moves

    def moves(
        self, ticker: str, bars: list[Bar], market_pct: float, has_news: bool | None
    ) -> list[dict[str, Any]]:
        """Today's move type, then the earlier big ones."""
        today = {
            "time": self.day,
            "changePct": change_pct(bars),
            **diagnose(bars, Context(market_pct, has_news)),
        }
        earlier = [
            m
            for m in self.store.get("stockMoveType", ticker, "all") or []
            if m["time"] < self.day.isoformat() and abs(m["changePct"]) >= KEEP_MOVE_PCT
        ]
        return [today, *earlier]

    def correct_move_types(self, tickers: Iterable[str], market_pct: float) -> None:
        """There were headlines, but none explained the move: then it was not "news-driven"."""
        for ticker in tickers:
            why = (self.store.get("stockWhy", ticker, "en") or [None])[0]
            if why and why["time"] == self.day.isoformat() and why["basis"] == "none":
                moves = self.moves(ticker, self.traded[ticker], market_pct, False)
                self.store.save([make_row("stockMoveType", moves, item=ticker)])

    def stock(self, stock: Stock, market_pct: float, news: list[Headline], complete: bool) -> Facts:
        """Publish one stock's numbers together, and return the facts the AI may use."""
        bars = self.bars(stock.ticker)
        pct = change_pct(bars)
        weather = big_picture(bars)
        moves = self.moves(stock.ticker, bars, market_pct, bool(news) if news or complete else None)
        pieces = {
            "stockPrices": {"price": bars[-1].close, "changePct": pct},
            "stockHistory": [vars(b) for b in bars],
            "stockWeather": weather,
            "stockMoveType": moves,
        }
        self.store.save([make_row(k, v, item=stock.ticker) for k, v in pieces.items()])
        self.traded[stock.ticker] = bars
        return Facts(
            subject=f"{stock.name} ({stock.ticker}), {self.day}",
            numbers={
                "change today %": round(pct, 2),
                "S&P 500 change today %": round(market_pct, 2),
                VOLUME_FACT: round(volume_ratio(bars), 2),
                "distance from its 200-day average %": round(weather["vsMa200Pct"], 1),
            },
            headlines=news,
            news_read=complete,
            scope=moves[0]["scope"],
        )

    def stocks(self, todo: Sequence[Stock], moves: dict[str, float], *, sentence: bool) -> None:
        """Every stock in `todo`, and the market's own sentence if asked for."""
        market_pct = moves.get(MARKET)
        no_news: list[str] = []
        no_price: list[str] = []
        too_new: set[str] = set()
        requests: list[Request] = []
        if market_pct is not None:
            self.read_news()
            self.save_headlines(todo, market=sentence)
        for stock in todo:
            if market_pct is None:
                no_price.append(stock.ticker)  # its move type needs the market's move
                continue
            news, complete = self.evidence(stock)
            if not complete:
                no_news.append(stock.ticker)
            try:
                facts = self.stock(stock, market_pct, news, complete)
            except PROBLEMS as e:
                if isinstance(e, TooNew) and stock.no_health == "new":
                    log.info("Prices: %s", e)
                    too_new.add(stock.ticker)
                    continue
                log.error("Prices: %s", e)
                no_price.append(stock.ticker)
                continue
            if news or complete:
                requests.append(stock_why(stock.ticker, self.day, facts))

        if market_pct is not None and sentence:
            requests += self.market_requests(moves, no_news)
        tickers = [s.ticker for s in STOCKS]
        self.outcomes["prices"] = Outcome.of(tickers, no_price)
        if market_pct is not None:
            self.outcomes["news"] = Outcome.of([*tickers, MARKET_NEWS], no_news)
        if self.sources.ai is None:
            self.outcomes["why"] = Outcome("off")
            return
        wanted = [*(s.ticker for s in todo), *([MARKET_NEWS] if sentence else [])]
        published = explain(self.store, self.sources.ai, requests).published
        done = {rid.partition(":")[2] or MARKET_NEWS for rid in published}
        if market_pct is not None:
            self.correct_move_types(done & self.traded.keys(), market_pct)
        self.outcomes["why"] = Outcome.of(
            [*tickers, MARKET_NEWS], sorted(set(wanted) - done - too_new)
        )

    def news(self, todo: Sequence[Stock], *, market: bool) -> None:
        """Without prices: what the news and filings say about each stock, and about the market if
        asked for. Nothing here says how or why a price moved."""
        self.read_news()
        self.save_headlines(todo, market=market)
        requests: list[Request] = []
        no_news: list[str] = []
        for stock in todo:
            news, complete = self.evidence(stock, for_move=False)
            if not complete:
                no_news.append(stock.ticker)
            if news:
                subject = f"{stock.name} ({stock.ticker}), {self.day}"
                facts = Facts(subject=subject, headlines=news, news_read=complete, about_move=False)
                requests.append(stock_news(stock.ticker, self.day, facts))
        if market:
            news = self.headlines(None, for_move=False) or []
            if self.articles is None:
                no_news.append(MARKET_NEWS)
            if news:
                facts = Facts(
                    subject=f"News about the US economy, {self.day}",
                    headlines=news,
                    about_move=False,
                )
                requests.append(day_sentence("marketNews", self.day, facts, NEWS_PROMPT))
        parts = [*(s.ticker for s in STOCKS), MARKET_NEWS]
        self.outcomes["news"] = Outcome.of(parts, no_news)
        if self.sources.ai is None:
            self.outcomes["why"] = Outcome("off")
            return
        published = explain(self.store, self.sources.ai, requests).published
        done = {rid.partition(":")[2] or MARKET_NEWS for rid in published}
        # A stock that was not in the news needs no text.
        wanted = {r.item or MARKET_NEWS for r in requests} | set(no_news)
        self.outcomes["why"] = Outcome.of(parts, sorted(wanted - done))

    def market_requests(self, moves: dict[str, float], no_news: list[str]) -> list[Request]:
        news = self.headlines(None)
        if news is None:
            no_news.append(MARKET_NEWS)
            return []
        names = {"SPY": "S&P 500", "QQQ": "Nasdaq-100", "DIA": "Dow", "IWM": "small companies"}
        facts = Facts(
            subject=f"The US stock market, {self.day}",
            numbers={f"{names[s]} change today %": round(p, 2) for s, p in moves.items()},
            headlines=news,
        )
        requests = [day_sentence("marketSentence", self.day, facts)]
        big = self.store.get("bigMove", "", "all")
        if big and big["active"]:
            requests.append(day_sentence("bigMoveSentence", self.day, facts))
        return requests


def run(
    store: Store,
    sources: Sources,
    now: datetime,
    *,
    everything: bool = False,
    allow: Iterable[str] = (),
) -> dict[str, Any]:
    """Do what is missing for the last finished trading day and return the new status."""
    r = _Run(store, sources, now, frozenset(allow))
    old: dict[str, Any] | None = store.get("dataStatus", "", "all")

    # What already worked for this day is not fetched again.
    again: set[str] = set()
    fresh = everything
    connected: dict[str, object] = {
        "market": sources.prices,
        "prices": sources.prices,
        "news": sources.news,
        "filings": sources.filings,
        "why": sources.ai,
    }
    for key in ("market", "prices", "news", "filings", "why"):
        job = job_in(old, key)
        if job is None or (job["state"] != "off" and job["day"] != r.day.isoformat()):
            fresh = True
        elif job["state"] == "off":
            fresh = fresh or connected[key] is not None
        else:
            again |= set(job["failed"])
    # A stock added since the last run has nothing yet.
    covered = {t["ticker"] for t in store.get("tickers", "", "all") or []}
    again |= {s.ticker for s in STOCKS} - covered
    todo = [s for s in STOCKS if fresh or s.ticker in again]
    log.info("Trading day %s: %s", r.day, "all" if fresh else sorted(again) or "nothing to redo")

    fields = ("ticker", "name", "sector", "no_health")
    publish(store, "tickers", [{k: getattr(s, k) for k in fields} for s in STOCKS])
    try:
        r.numbers()
    except Exception:
        log.exception("The numbers job stopped")
        r.outcomes["numbers"] = Outcome("failed", [*ORDER, CALENDAR, MOOD])
    try:
        r.filings()
    except Exception:
        log.exception("The filings job stopped")
        r.outcomes["filings"] = Outcome("failed", [s.ticker for s in STOCKS])
    try:
        r.health()
    except Exception:
        log.exception("The company health job stopped")
        r.outcomes["health"] = Outcome("failed", [s.ticker for s in STOCKS])
    if sources.prices is None:
        r.outcomes["market"] = r.outcomes["prices"] = Outcome("off")
        if fresh or again:
            try:
                r.news(todo, market=fresh or MARKET_NEWS in again)
            except Exception:
                log.exception("The news job stopped")
                failed = Outcome("failed", [*(s.ticker for s in STOCKS), MARKET_NEWS])
                r.outcomes.setdefault("news", failed)
                r.outcomes.setdefault("why", failed)
    elif fresh or again:
        try:
            r.stocks(todo, r.market(), sentence=fresh or MARKET_NEWS in again)
        except Exception:
            log.exception("The stocks job stopped")
            r.outcomes.setdefault("market", Outcome("failed", list(FUNDS.values())))
            r.outcomes.setdefault("prices", Outcome("failed", [s.ticker for s in STOCKS]))
    status: dict[str, Any] = clean("dataStatus", update_status(old, r.outcomes, r.day, now))
    publish(store, "dataStatus", status)
    return status


def sources_from_env() -> Sources:
    per_minute = int(os.environ.get("TWELVE_DATA_CALLS_PER_MINUTE") or FREE_CALLS_PER_MINUTE)
    price_key = os.environ.get("TWELVE_DATA_API_KEY")
    agent = os.environ.get("SEC_USER_AGENT", "")
    sec = Sec(agent) if "@" in agent else None
    has_ai = os.environ.get("GEMINI_API_KEY") and os.environ.get("GROQ_API_KEY")
    return Sources(
        prices=TwelveData(price_key, per_minute) if price_key else None,
        economy=Official(os.environ.get("BLS_API_KEY")),
        news=Gdelt(NEWS_SITES),
        ai=providers_from_env() if has_ai else None,
        filings=sec,
        reports=sec,
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true", help="fetch everything again")
    parser.add_argument("--allow", default="", help="tickers whose very large move is real")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)  # it logs URLs, which can hold keys

    missing = [name for name in ("SUPABASE_URL", "SUPABASE_SECRET_KEY") if not os.environ.get(name)]
    if missing:
        log.error("Missing keys: %s. Add them to the repo's GitHub Secrets.", ", ".join(missing))
        return 1
    store = SupabaseStore(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SECRET_KEY"])
    if problem := store.problem():
        log.error(problem)
        return 1
    allow = [t.strip().upper() for t in args.allow.split(",") if t.strip()]
    status = run(store, sources_from_env(), datetime.now(UTC), everything=args.all, allow=allow)

    for j in status["jobs"]:
        log.info("Job %s: %s", j["key"], j["state"])
    bad = [j for j in status["jobs"] if j["state"] in ("partial", "failed")]
    for j in bad:
        log.error("%s: %s (%s)", j["key"], j["state"], ", ".join(j["failed"]))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
