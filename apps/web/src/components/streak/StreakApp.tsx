"use client";

import { ArrowRight, Check, Flame, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { CLOUD_READY, removeFriend, useCloud, type Friend } from "@/lib/cloud";
import { currentStreak, isMarketDay, lastMarketDays, longestStreak, together } from "@/lib/market-days";
import { shareLink } from "@/lib/share";
import { useDays, useToday } from "@/lib/streak";
import { useAccount } from "@/lib/use-account";
import { DANGER, PRIMARY, TEXT_BUTTON } from "../account/controls";

type T = Dictionary["me"]["streak"];

export function StreakApp({ locale, intl, t, whyHref }: { locale: string; intl: string; t: T; whyHref: string }) {
  const today = useToday();
  const list = useDays();
  const days = new Set(list);
  const n = today ? currentStreak(days, today) : 0;
  const done = today !== null && days.has(today);
  const open = today !== null && isMarketDay(today);

  return (
    <div className="space-y-5">
      <section className="space-y-6 rounded-3xl bg-ink p-6 text-on-ink sm:p-8">
        <div className="flex items-end gap-4">
          <Flame className={`h-14 w-14 shrink-0 ${n > 0 ? "text-accent-bg" : "text-ink-muted"}`} aria-hidden />
          <p>
            <span className="num block text-6xl font-bold leading-none">{n}</span>
            <span className="mt-1 block text-[15px] font-bold">{n === 1 ? t.unitOne : t.unit}</span>
          </p>
          <span className="ml-auto text-sm text-ink-muted">{fmt(t.longest, { n: longestStreak(days) })}</span>
        </div>
        {today && (
          <ol className="grid grid-cols-5 gap-2">
            {lastMarketDays(today, 5).map((d) => (
              <li key={d} className="flex flex-col items-center gap-1.5 text-xs text-ink-muted">
                <span className={`flex h-11 w-11 items-center justify-center rounded-full ${days.has(d) ? "bg-accent-bg text-on-accent" : "border border-ink-line"}`}>
                  {days.has(d) && <Check className="h-5 w-5" aria-hidden />}
                </span>
                <time dateTime={d}>{new Date(`${d}T00:00:00Z`).toLocaleDateString(intl, { weekday: "short", timeZone: "UTC" })}</time>
              </li>
            ))}
          </ol>
        )}
        <p className="text-[15px] leading-relaxed">{today === null ? "" : done ? t.doneToday : open ? t.openToday : t.closedToday}</p>
        {open && !done && (
          <div className="flex flex-wrap gap-2">
            <Link href={whyHref} className="inline-flex min-h-11 items-center gap-1 rounded-2xl bg-accent-bg px-5 text-sm font-bold text-on-accent">
              {t.readCta} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href={`/${locale}/diary`} className="inline-flex min-h-11 items-center rounded-2xl border border-ink-line px-5 text-sm font-bold">
              {t.writeCta}
            </Link>
          </div>
        )}
      </section>

      <Friends locale={locale} t={t} days={days} today={today} />

      <section className="space-y-3 rounded-3xl border border-border bg-panel p-6">
        <h2 className="text-lg font-bold">{t.howTitle}</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-muted">
          {t.how.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Friends({ locale, t, days, today }: { locale: string; t: T; days: Set<string>; today: string | null }) {
  const cloud = useCloud();
  const { account, failed, reload } = useAccount();
  const [copied, setCopied] = useState(false);
  const joined = account?.friends.filter((f) => f.joinedByMe).length ?? 0;

  return (
    <section className="space-y-4 rounded-3xl border border-border bg-panel p-6">
      <div className="space-y-1">
        <h2 className="text-lg font-bold">{t.friendsTitle}</h2>
        <p className="text-sm leading-relaxed text-muted">{CLOUD_READY ? t.friendsIntro : t.friendsSoon}</p>
      </div>
      {CLOUD_READY && cloud.status === "out" && (
        <Link href={`/${locale}/account`} className={PRIMARY}>
          {t.signIn}
        </Link>
      )}
      {failed && <p className="text-sm text-alert">{t.loadFailed}</p>}
      {account && (
        <>
          {account.friends.length === 0 ? (
            <p className="text-[15px] text-muted">{t.empty}</p>
          ) : (
            <ul className="divide-y divide-border">
              {account.friends.map((f) => (
                <FriendRow key={f.id} f={f} t={t} days={days} today={today} onRemoved={reload} />
              ))}
            </ul>
          )}
          {!account.name && (
            <Link href={`/${locale}/account`} className="block text-sm font-bold underline underline-offset-2">
              {t.nameNeeded}
            </Link>
          )}
          <button
            type="button"
            className={PRIMARY}
            onClick={async () => {
              const result = await shareLink(t.inviteText, `${location.origin}/${locale}/invite?code=${account.inviteCode}`);
              setCopied(result === "copied");
            }}
          >
            <UserPlus className="h-5 w-5" aria-hidden /> {t.invite}
          </button>
          <p className="text-sm text-faint" aria-live="polite">
            {copied ? t.copied : joined > 0 ? fmt(t.joined, { n: joined }) : ""}
          </p>
        </>
      )}
    </section>
  );
}

function FriendRow({ f, t, days, today, onRemoved }: { f: Friend; t: T; days: Set<string>; today: string | null; onRemoved: () => Promise<void> }) {
  const [sure, setSure] = useState(false);
  const [failed, setFailed] = useState(false);
  const n = today ? currentStreak(together(days, f.days), today) : 0;
  const here = today !== null && f.days.has(today);
  const name = f.name || t.noName;
  return (
    <li className="space-y-2 py-3">
      <div className="flex items-center gap-3">
        <Flame className={`h-6 w-6 shrink-0 ${n > 0 ? "text-accent" : "text-ghost"}`} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{name}</span>
          <span className="text-xs text-faint">{here ? t.here : t.waiting}</span>
        </span>
        <span className="text-sm font-bold">{n === 1 ? t.togetherOne : fmt(t.together, { n })}</span>
        <button type="button" aria-label={`${t.remove}: ${name}`} onClick={() => setSure(true)} className="flex h-11 w-11 items-center justify-center rounded-full text-faint hover:text-foreground">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      {sure && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-panel-2 p-3 text-sm">
          <span className="font-bold">{fmt(t.removeSure, { name })}</span>
          <button
            type="button"
            className={DANGER}
            onClick={async () => {
              try {
                await removeFriend(f.id);
                await onRemoved();
              } catch {
                setFailed(true);
              }
            }}
          >
            {t.yes}
          </button>
          <button type="button" onClick={() => setSure(false)} className={TEXT_BUTTON} aria-label={t.remove}>
            <X className="h-4 w-4" aria-hidden />
          </button>
          {failed && <span className="text-alert">{t.loadFailed}</span>}
        </div>
      )}
    </li>
  );
}

