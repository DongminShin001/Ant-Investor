"""The morning email, without any network."""

import json
from datetime import timedelta
from pathlib import Path
from uuid import UUID

import httpx
import pytest

from ant_pipeline.morning_email import (
    LANGS,
    Issue,
    Lang,
    MailList,
    Person,
    Resend,
    is_fresh,
    load_issue,
    load_texts,
    main,
    pick,
    render,
    send_all,
)
from ant_pipeline.store import MemoryStore

FIXTURE = Path(__file__).parent / "fixtures/sample_content.json"
SITE = "https://ant.example"
ADDRESS = "PO Box 1, Fairfax, VA 22030"


def sample_store() -> MemoryStore:
    store = MemoryStore()
    for r in json.loads(FIXTURE.read_text(encoding="utf-8")):
        store.rows[(r["key"], r["item"], r["locale"])] = r["value"]
    return store


def issue(lang: Lang = "en") -> Issue:
    found = load_issue(sample_store(), lang)
    assert found
    return found


def person(n: int = 1, lang: Lang = "en", tickers: list[str] | None = None) -> Person:
    return Person(
        user_id=UUID(int=n),
        email=f"p{n}@example.com",
        locale=lang,
        token=UUID(int=1000 + n),
        tickers=tickers or [],
        invite_code=f"code{n}",
    )


@pytest.mark.parametrize("lang", LANGS)
def test_every_email_has_what_the_law_needs(lang: Lang) -> None:
    e = render(issue(lang), person(lang=lang), SITE, ADDRESS)
    link = f"{SITE}/{lang}/unsubscribe?token={UUID(int=1001)}"
    for body in (e.html, e.text):
        assert link in body
        assert ADDRESS in body
        assert load_texts(lang).why in body
    assert "{" not in e.text + e.subject


def test_own_stocks_come_first() -> None:
    i = issue()
    own, mine = pick(i, ["AAPL", "NOPE"])
    assert mine and [s.ticker for s in own] == ["AAPL"]
    top, mine = pick(i, ["NOPE"])
    assert not mine and len(top) == 3
    assert abs(top[0].pct or 0) >= abs(top[1].pct or 0)


def test_words_from_another_day_are_never_used() -> None:
    store = sample_store()
    whys = store.rows[("stockWhy", "NVDA", "en")]
    whys[0]["time"] = "2020-01-02"
    whys[0]["easy"] = "OLD NEWS"
    found = load_issue(store, "en")
    assert found
    nvda = next(s for s in found.stocks if s.ticker == "NVDA")
    assert nvda.easy is None
    e = render(found, person(tickers=["NVDA"]), SITE, ADDRESS)
    assert "OLD NEWS" not in e.html and load_texts("en").noWhy in e.text


def without_prices(lang: Lang) -> MemoryStore:
    """What the site publishes until it has a price licence: news, and no reasons for moves."""
    full, store = sample_store(), MemoryStore()
    day = full.rows[("marketSentence", "", lang)]["date"]
    store.rows[("tickers", "", "all")] = full.rows[("tickers", "", "all")]
    store.rows[("marketNews", "", lang)] = {"date": day, "text": "MARKET NEWS"}
    for ticker, time in (("AAPL", day), ("NVDA", day), ("TSLA", "2020-01-02")):
        store.rows[("stockNews", ticker, lang)] = [
            {
                "time": time,
                "easy": f"{ticker} NEWS",
                "advanced": "More.",
                "headline": "H",
                "headlineSource": {"name": "Reuters", "url": "https://news.example/1"},
                "basis": "news",
            }
        ]
    return store


@pytest.mark.parametrize("lang", LANGS)
def test_works_without_prices(lang: Lang) -> None:
    i = load_issue(without_prices(lang), lang)
    assert i and i.market == "MARKET NEWS"
    assert {s.ticker for s in i.stocks} == {"AAPL", "NVDA"}, "old news stays out"
    t = load_texts(lang)
    for tickers, heading in (([], t.news), (["NVDA"], t.mine)):
        e = render(i, person(lang=lang, tickers=tickers), SITE, ADDRESS)
        assert "NVDA NEWS" in e.text and heading in e.text
        assert "https://news.example/1" in e.html, "the source is linked"
        assert "%" not in e.subject + e.text
        assert t.prices.partition("{")[0] not in e.text
        assert "None" not in e.text and "{" not in e.text + e.subject


def test_a_reason_without_a_move_is_left_out() -> None:
    store = sample_store()
    for key in [k for k in store.rows if k[0] == "stockMoveType"]:
        del store.rows[key]
    assert load_issue(store, "en") is None


def test_text_is_escaped() -> None:
    i = issue()
    bad = Issue(i.lang, i.day, "<script>x</script>", i.stocks)
    assert "<script>" not in render(bad, person(), SITE, ADDRESS).html


def test_freshness() -> None:
    i = issue()
    assert not is_fresh(i, i.day)
    assert is_fresh(i, i.day + timedelta(days=1))
    assert is_fresh(i, i.day + timedelta(days=3)), "Friday's news on Monday"
    assert not is_fresh(i, i.day + timedelta(days=4))


class Server:
    """Supabase and Resend in one fake."""

    def __init__(self, people: list[Person], mail_status: int = 200) -> None:
        self.people = people
        self.mail_status = mail_status
        self.claimed: set[str] = set()
        self.mails: list[httpx.Request] = []

    def __call__(self, req: httpx.Request) -> httpx.Response:
        if req.url.host == "api.resend.com":
            self.mails.append(req)
            return httpx.Response(self.mail_status, json={"data": []})
        if req.url.path.endswith("morning_email_list"):
            left = [p for p in self.people if str(p.user_id) not in self.claimed]
            return httpx.Response(200, json=[p.model_dump(mode="json") for p in left])
        if req.method == "DELETE":
            self.claimed.clear()
            return httpx.Response(204)
        new = [r for r in json.loads(req.content) if r["user_id"] not in self.claimed]
        self.claimed |= {r["user_id"] for r in new}
        return httpx.Response(201, json=new)


def run(server: Server, limit: int = 1000) -> tuple[int, int]:
    client = httpx.Client(transport=httpx.MockTransport(server))
    return send_all(
        {"en": issue("en"), "ko": issue("ko")},
        MailList("https://x.supabase.co", "sb_secret_1", client),
        Resend("re_1", "Ant <a@ant.example>", client),
        site=SITE,
        address=ADDRESS,
        limit=limit,
    )


def test_send_once_in_batches() -> None:
    server = Server([person(n, "ko" if n % 2 else "en") for n in range(1, 151)])
    assert run(server) == (150, 0)
    assert [len(json.loads(m.content)) for m in server.mails] == [100, 50]
    first = json.loads(server.mails[0].content)[0]
    assert first["to"] == ["p1@example.com"]
    assert first["headers"]["List-Unsubscribe"] == (
        f"<{SITE}/api/unsubscribe?token={UUID(int=1001)}>"
    )
    assert server.mails[0].headers["Idempotency-Key"] != server.mails[1].headers["Idempotency-Key"]
    assert run(server) == (0, 0)


def test_daily_limit() -> None:
    server = Server([person(n) for n in range(1, 151)])
    assert run(server, limit=120) == (120, 30)


def test_refused_mail_can_be_sent_later() -> None:
    server = Server([person()], mail_status=422)
    assert run(server) == (0, 1)
    assert not server.claimed


def test_unclear_answer_is_not_sent_twice() -> None:
    server = Server([person()], mail_status=503)
    assert run(server) == (0, 1)
    assert len(server.mails) == 3
    assert len({m.headers["Idempotency-Key"] for m in server.mails}) == 1
    assert server.claimed


def test_no_address_no_email(monkeypatch: pytest.MonkeyPatch) -> None:
    for name in ("SUPABASE_URL", "SUPABASE_SECRET_KEY", "SITE_URL"):
        monkeypatch.setenv(name, "https://x.example")
    monkeypatch.delenv("MAIL_POSTAL_ADDRESS", raising=False)
    with pytest.raises(SystemExit, match="MAIL_POSTAL_ADDRESS"):
        main([])


def test_preview(tmp_path: Path) -> None:
    assert main(["--preview", str(tmp_path), "--content", str(FIXTURE)]) == 0
    assert "내 종목" in (tmp_path / "ko.html").read_text(encoding="utf-8")
