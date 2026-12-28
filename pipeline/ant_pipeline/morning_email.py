"""The one-minute morning email.

Built only from what the site already published (no AI calls here), so an email can never
say more than the site does. Sent on mornings after a market day:

  python -m ant_pipeline.morning_email                      send (needs the env vars below)
  python -m ant_pipeline.morning_email --preview out/ \\
      --content tests/fixtures/sample_content.json          write en.html and ko.html, send nothing

US law (CAN-SPAM) needs a real postal address and a working unsubscribe link in every
email, so sending refuses to start without them.
"""

from __future__ import annotations

import argparse
import json
import logging
import os
import sys
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import UTC, date, datetime
from html import escape
from pathlib import Path
from typing import Any, Literal
from uuid import UUID

import httpx
from pydantic import BaseModel, ConfigDict, TypeAdapter

from .content_map import MAP_PATH
from .content_models import DayText, HeadlineSource, StockMoveType, StockWhy, TickerInfo
from .market_calendar import NEW_YORK, previous_open
from .store import MemoryStore, Store, SupabaseStore

log = logging.getLogger(__name__)
Lang = Literal["en", "ko"]
LANGS: tuple[Lang, ...] = ("en", "ko")
STOCKS_PER_EMAIL = 3
BATCH = 100
"""Most emails Resend takes in one request."""


class Texts(BaseModel):
    """Fixed email texts, kept with the site's language files."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    brand: str
    subject: str
    subjectMine: str
    subjectPlain: str
    """The "Plain" subjects are for when no prices are published."""
    subjectMinePlain: str
    eyebrow: str
    market: str
    mine: str
    movers: str
    news: str
    noWhy: str
    source: str
    more: str
    diaryTitle: str
    diaryLink: str
    inviteTitle: str
    inviteLink: str
    disclaimer: str
    prices: str
    why: str
    unsubscribe: str


def load_texts(lang: Lang) -> Texts:
    path = MAP_PATH.parents[1] / "i18n/email" / f"{lang}.json"
    return Texts.model_validate_json(path.read_text(encoding="utf-8"))


class StockNews(BaseModel):
    """What the news said about a stock, published while the site may not show prices."""

    time: date
    easy: str


@dataclass(frozen=True)
class Stock:
    ticker: str
    name: str
    pct: float | None
    """None while the site shows no prices (no licence yet)."""
    easy: str | None
    """The published sentence, or None when there is none for this day."""
    source: HeadlineSource | None


@dataclass(frozen=True)
class Issue:
    """Everything published about one market day, in one language."""

    lang: Lang
    day: date
    market: str | None
    stocks: list[Stock]
    """Biggest move first."""


class Person(BaseModel):
    user_id: UUID
    email: str
    locale: Lang
    token: UUID
    tickers: list[str]
    invite_code: str


@dataclass(frozen=True)
class Email:
    subject: str
    html: str
    text: str
    unsubscribe_url: str


def day_text(store: Store, key: str, lang: Lang) -> DayText | None:
    raw = store.get(key, "", lang)
    return DayText.model_validate(raw) if raw else None


def load_issue(store: Store, lang: Lang) -> Issue | None:
    """The newest published day. Only words about that same day are used."""
    markets = [m for k in ("marketSentence", "marketNews") if (m := day_text(store, k, lang))]
    names: dict[str, str] = {}
    moves: dict[str, list[StockMoveType]] = {}
    whys: dict[str, list[StockWhy]] = {}
    news: dict[str, list[StockNews]] = {}
    for t in TypeAdapter(list[TickerInfo]).validate_python(store.get("tickers", "", "all") or []):
        names[t.ticker] = t.name
        moves[t.ticker] = TypeAdapter(list[StockMoveType]).validate_python(
            store.get("stockMoveType", t.ticker, "all") or []
        )
        whys[t.ticker] = TypeAdapter(list[StockWhy]).validate_python(
            store.get("stockWhy", t.ticker, lang) or []
        )
        news[t.ticker] = TypeAdapter(list[StockNews]).validate_python(
            store.get("stockNews", t.ticker, lang) or []
        )
    days = [m.date for m in markets]
    days += [w.time for found in whys.values() for w in found]
    days += [n.time for found in news.values() for n in found]
    if not days:
        return None
    day = max(days)
    stocks = []
    for ticker, name in names.items():
        move = next((m for m in moves[ticker] if m.time == day), None)
        # "Why it moved" needs a move, so a reason without one is left out.
        why = next((w for w in whys[ticker] if w.time == day), None) if move else None
        said = why or next((n for n in news[ticker] if n.time == day), None)
        if move or said:
            stocks.append(
                Stock(
                    ticker,
                    name,
                    move.change_pct if move else None,
                    said.easy if said else None,
                    why.headline_source if why else None,
                )
            )
    stocks.sort(key=lambda s: -abs(s.pct or 0))
    market = next((m.text for m in markets if m.date == day), None)
    return Issue(lang, day, market, stocks) if stocks else None


def is_fresh(issue: Issue, today: date) -> bool:
    """About the last day the market was open. Older news is not a morning email."""
    return issue.day == previous_open(today)


def day_label(day: date, lang: Lang) -> str:
    if lang == "ko":
        return f"{day.month}월 {day.day}일"
    return f"{day:%B} {day.day}"


def named(s: Stock) -> str:
    return s.name if s.pct is None else f"{s.name} {s.pct:+.1f}%"


def pick(issue: Issue, tickers: list[str]) -> tuple[list[Stock], bool]:
    """The reader's own stocks, or the biggest explained moves when we cover none of them."""
    mine = [s for s in issue.stocks if s.ticker in tickers]
    if mine:
        return mine[:STOCKS_PER_EMAIL], True
    return ([s for s in issue.stocks if s.easy] or issue.stocks)[:STOCKS_PER_EMAIL], False


def render(issue: Issue, person: Person, site: str, address: str) -> Email:
    t = load_texts(issue.lang)
    site = site.rstrip("/")
    home = f"{site}/{issue.lang}"
    stocks, mine = pick(issue, person.tickers)
    day = day_label(issue.day, issue.lang)
    top = stocks[0]
    if top.pct is None:
        subject = (t.subjectMinePlain if mine else t.subjectPlain).format(name=top.name)
    else:
        subject = (t.subjectMine if mine else t.subject).format(
            name=top.name, pct=f"{top.pct:+.1f}%"
        )
    unsubscribe = f"{home}/unsubscribe?token={person.token}"
    invite = f"{home}/invite?code={person.invite_code}"
    has_prices = any(s.pct is not None for s in stocks)
    heading = t.mine if mine else t.movers if has_prices else t.news
    disclaimer = f"{t.prices.format(date=day)} {t.disclaimer}" if has_prices else t.disclaimer

    def link(url: str, label: str) -> str:
        style = "color:#12161c;font-weight:bold"
        return f'<a href="{escape(url)}" style="{style}">{escape(label)}</a>'

    def title(text: str) -> str:
        return f'<h2 style="font-size:16px;margin:28px 0 6px">{escape(text)}</h2>'

    rows = []
    lines = [t.eyebrow.format(date=day), ""]
    market = ""
    if issue.market:
        market = f'{title(t.market)}<p style="margin:0">{escape(issue.market)}</p>'
        lines += [t.market, issue.market, ""]
    lines.append(heading)
    for s in stocks:
        easy = s.easy or t.noWhy
        url = f"{home}/stock/{s.ticker}"
        source = ""
        if s.source:
            label = t.source.format(name=s.source.name)
            source = (
                f'<br><a href="{escape(s.source.url)}" '
                f'style="color:#5b6573;font-size:13px">{escape(label)}</a>'
            )
        rows.append(
            '<p style="margin:0 0 16px">'
            f"<strong>{escape(named(s))}</strong><br>"
            f"{escape(easy)} {link(url, t.more)}{source}</p>"
        )
        lines += [f"{named(s)}: {easy}", url]
    lines += [
        "",
        t.diaryTitle,
        f"{t.diaryLink}: {home}/diary",
        "",
        t.inviteTitle,
        f"{t.inviteLink}: {invite}",
        "",
        disclaimer,
        t.why,
        f"{t.unsubscribe}: {unsubscribe}",
        f"{t.brand}, {address}",
    ]
    html = f"""<!doctype html>
<html lang="{issue.lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width"><title>{escape(subject)}</title></head>
<body style="margin:0;background:#f3f5f7;color:#12161c">
<div style="max-width:560px;margin:0 auto;padding:28px 24px;background:#ffffff;\
font:16px/1.6 -apple-system,'Segoe UI',Roboto,'Apple SD Gothic Neo','Malgun Gothic',sans-serif">
<p style="margin:0;font-size:20px;font-weight:bold">{escape(t.brand)}</p>
<p style="margin:2px 0 0;font-size:13px;color:#5b6573">{escape(t.eyebrow.format(date=day))}</p>
{market}
{title(heading)}{"".join(rows)}
<p style="margin:24px 0 0;padding:16px;background:#fff9e6;border-radius:12px">\
<strong>{escape(t.diaryTitle)}</strong><br>{link(f"{home}/diary", t.diaryLink)}</p>
<p style="margin:20px 0 0">{escape(t.inviteTitle)}<br>{link(invite, t.inviteLink)}</p>
<p style="margin:28px 0 0;font-size:12px;color:#5b6573">{escape(disclaimer)}<br>
{escape(t.why)} <a href="{escape(unsubscribe)}" style="color:#5b6573">\
{escape(t.unsubscribe)}</a><br>
{escape(t.brand)}, {escape(address)}</p>
</div></body></html>
"""
    return Email(subject, html, "\n".join(lines), unsubscribe)


_PEOPLE = TypeAdapter(list[Person])


class MailList:
    """Who gets it, and who already did. Uses the secret key, so pipeline only."""

    def __init__(self, url: str, secret_key: str, client: httpx.Client) -> None:
        self._url = f"{url.rstrip('/')}/rest/v1"
        self._headers = {"apikey": secret_key}
        self._client = client

    def waiting(self, day: date) -> list[Person]:
        res = self._client.post(
            f"{self._url}/rpc/morning_email_list",
            json={"market_day": day.isoformat()},
            headers=self._headers,
        )
        res.raise_for_status()
        return _PEOPLE.validate_json(res.content)

    def claim(self, day: date, people: list[Person]) -> list[Person]:
        """Mark them as sent first. Someone another run already took is left out."""
        res = self._client.post(
            f"{self._url}/email_sends",
            params={"on_conflict": "user_id,day"},
            json=[{"user_id": str(p.user_id), "day": day.isoformat()} for p in people],
            headers={
                **self._headers,
                "Prefer": "resolution=ignore-duplicates,return=representation",
            },
        )
        res.raise_for_status()
        won = {UUID(r["user_id"]) for r in res.json()}
        return [p for p in people if p.user_id in won]

    def release(self, day: date, people: list[Person]) -> None:
        ids = ",".join(str(p.user_id) for p in people)
        res = self._client.delete(
            f"{self._url}/email_sends",
            params={"day": f"eq.{day.isoformat()}", "user_id": f"in.({ids})"},
            headers=self._headers,
        )
        res.raise_for_status()


class Rejected(Exception):
    """Resend refused the request, so nothing was sent."""


class Resend:
    """https://resend.com/docs/api-reference/emails/send-batch-emails"""

    def __init__(self, api_key: str, sender: str, client: httpx.Client) -> None:
        self._headers = {"Authorization": f"Bearer {api_key}"}
        self._sender = sender
        self._client = client

    def send(self, emails: list[tuple[str, Email]], key: str, site: str) -> None:
        body = [
            {
                "from": self._sender,
                "to": [to],
                "subject": e.subject,
                "html": e.html,
                "text": e.text,
                "headers": {
                    # Lets mail apps show their own unsubscribe button (RFC 8058).
                    "List-Unsubscribe": f"<{one_click_url(site, e)}>",
                    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
                },
            }
            for to, e in emails
        ]
        # The same key makes a repeated request safe: Resend sends it only once.
        headers = {**self._headers, "Idempotency-Key": key}
        for attempt in range(3):
            try:
                res = self._client.post(
                    "https://api.resend.com/emails/batch", json=body, headers=headers
                )
            except httpx.HTTPError:
                if attempt == 2:
                    raise
                continue
            if res.status_code >= 500 and attempt < 2:
                continue
            if 400 <= res.status_code < 500:
                raise Rejected(f"HTTP {res.status_code}")
            res.raise_for_status()
            return


def one_click_url(site: str, e: Email) -> str:
    return f"{site.rstrip('/')}/api/unsubscribe?{e.unsubscribe_url.split('?', 1)[1]}"


def send_all(
    issues: Mapping[Lang, Issue],
    people: MailList,
    mailer: Resend,
    *,
    site: str,
    address: str,
    limit: int,
) -> tuple[int, int]:
    """Returns (sent, not sent)."""
    day = next(iter(issues.values())).day
    waiting = [p for p in people.waiting(day) if p.locale in issues]
    sent = 0
    for start in range(0, min(len(waiting), limit), BATCH):
        batch = people.claim(day, waiting[start : min(start + BATCH, limit)])
        if not batch:
            continue
        emails = [(p.email, render(issues[p.locale], p, site, address)) for p in batch]
        try:
            mailer.send(emails, f"morning/{day}/{batch[0].user_id}/{len(batch)}", site)
        except Rejected as e:
            log.error("Resend refused a batch of %d: %s", len(batch), e)
            people.release(day, batch)
            break  # The next batch would fail the same way.
        except httpx.HTTPError as e:
            # Unclear whether it went out. Better one missed email than the same one twice.
            log.error("Resend did not answer for a batch of %d: %s", len(batch), type(e).__name__)
            continue
        sent += len(batch)
    return sent, len(waiting) - sent


def preview(content: Path, out: Path) -> None:
    store = MemoryStore()
    for row in json.loads(content.read_text(encoding="utf-8")):
        store.rows[(row["key"], row["item"], row["locale"])] = row["value"]
    out.mkdir(parents=True, exist_ok=True)
    zero = UUID(int=0)
    for lang in LANGS:
        issue = load_issue(store, lang)
        if issue is None:
            raise SystemExit("Nothing to send in that content")
        who = Person(
            user_id=zero,
            email="",
            locale=lang,
            token=zero,
            tickers=["NVDA", "AAPL"],
            invite_code="preview",
        )
        html = render(issue, who, "https://example.com", "[postal address]").html
        (out / f"{lang}.html").write_text(html, encoding="utf-8")


def need(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise SystemExit(f"{name} is not set; not sending anything")
    return value


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    # httpx logs every address it calls, and those contain user ids.
    logging.getLogger("httpx").setLevel(logging.WARNING)
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview", type=Path)
    parser.add_argument("--content", type=Path)
    args = parser.parse_args(argv)
    if args.preview:
        if not args.content:
            parser.error("--preview needs --content")
        preview(args.content, args.preview)
        return 0

    url, key = need("SUPABASE_URL"), need("SUPABASE_SECRET_KEY")
    site, address = need("SITE_URL"), need("MAIL_POSTAL_ADDRESS")
    sender, api_key = need("MAIL_FROM"), need("RESEND_API_KEY")
    # Resend's free plan allows 100 emails a day; the rest is for sign-in codes.
    limit = int(os.environ.get("MAIL_DAILY_LIMIT") or 80)

    client = httpx.Client(timeout=30)
    store = SupabaseStore(url, key, client)
    today = datetime.now(UTC).astimezone(NEW_YORK).date()
    found: dict[Lang, Any] = {lang: load_issue(store, lang) for lang in LANGS}
    issues: dict[Lang, Issue] = {k: i for k, i in found.items() if i and is_fresh(i, today)}
    if len(issues) != len(LANGS) or len({i.day for i in issues.values()}) != 1:
        log.warning("No fresh explanation in both languages, so no email today.")
        return 0
    sent, missed = send_all(
        issues,
        MailList(url, key, client),
        Resend(api_key, sender, client),
        site=site,
        address=address,
        limit=limit,
    )
    log.info("Sent %d, not sent %d", sent, missed)
    return 1 if missed else 0


if __name__ == "__main__":
    sys.exit(main())
