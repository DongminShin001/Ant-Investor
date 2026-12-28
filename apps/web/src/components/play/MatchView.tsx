"use client";

import { ArrowRight, Equal, Shuffle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { antPercent, investorType, matchPath, TYPE_AXES, type InvestorType, type TraitLetter } from "@/lib/play";
import { parseAnt, saveFriend, useAntAnswers, useTypeAnswers } from "@/lib/play-store";
import { Card, Chip } from "../ui";
import { ResultActions } from "./ResultActions";

/** Compares the type in the link with the visitor's own saved type, trait by trait. */
export function MatchView({
  friendCode,
  locale,
  t,
  types,
  traits,
  percent,
  result,
}: {
  friendCode: InvestorType;
  locale: string;
  t: Dictionary["play"]["match"];
  types: Dictionary["play"]["type"]["types"];
  traits: Dictionary["play"]["type"]["traits"];
  percent: string;
  result: Dictionary["play"]["result"];
}) {
  const friendAnt = parseAnt(useSearchParams().get("ant"));
  const typeAnswers = useTypeAnswers();
  const antAnswers = useAntAnswers();
  const remember = () => saveFriend({ code: friendCode, ant: friendAnt });

  if (!typeAnswers) {
    return (
      <Card className="space-y-4 p-6 sm:p-8">
        <h2 className="text-2xl font-black tracking-tight sm:text-3xl">{t.invite}</h2>
        <p className="leading-relaxed text-muted">{t.inviteBody}</p>
        <Link
          href={`/${locale}/play/type`}
          onClick={remember}
          className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-accent-bg px-6 font-bold text-on-accent"
        >
          {t.start} <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </Card>
    );
  }

  const me = investorType(typeAnswers).code;
  const myAnt = antAnswers && antPercent(antAnswers);
  const alike = TYPE_AXES.filter((_, i) => me[i] === friendCode[i]).length;
  const level = t.levels[`n${alike}` as keyof typeof t.levels];
  const lead = myAnt !== null && friendAnt !== null ? myAnt - friendAnt : null;

  return (
    <div className="space-y-6">
      {me === friendCode && myAnt === friendAnt && <p className="rounded-2xl bg-soft px-5 py-4 text-on-soft">{t.ownLink}</p>}

      <Card className="space-y-3 p-6 sm:p-8">
        <p className="font-bold text-accent">{fmt(t.alike, { n: alike })}</p>
        <h2 className="text-3xl font-black tracking-tight sm:text-4xl">{level.name}</h2>
        <p className="text-[17px] leading-relaxed text-muted">{level.body}</p>
        <p className="text-sm text-muted">
          {t.you}: <strong className="text-foreground">{types[me].name}</strong> · {t.friend}:{" "}
          <strong className="text-foreground">{types[friendCode].name}</strong>
        </p>
      </Card>

      <ResultActions
        text={fmt(t.shareText, { me: types[me].name, friend: types[friendCode].name, n: alike })}
        path={matchPath(locale, me, myAnt)}
        shareLabel={t.share}
        labels={result}
      />

      <ul className="grid gap-4 md:grid-cols-2">
        {TYPE_AXES.map(([left], i) => {
          const mine = me[i] as TraitLetter;
          const theirs = friendCode[i] as TraitLetter;
          const same = mine === theirs;
          const Icon = same ? Equal : Shuffle;
          return (
            <li key={left} className="space-y-2 rounded-3xl border border-border bg-panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-black">{same ? traits[mine].name : `${traits[mine].name} × ${traits[theirs].name}`}</h3>
                <Chip tone={same ? "soft" : "neutral"}>
                  <Icon className="h-3.5 w-3.5" aria-hidden /> {same ? t.same : t.different}
                </Chip>
              </div>
              <p className="leading-relaxed text-muted">{t.traits[left][same ? "same" : "different"]}</p>
            </li>
          );
        })}
      </ul>

      {friendAnt !== null && (
        <Card className="space-y-4 p-6">
          <h2 className="text-lg font-black">{t.antTitle}</h2>
          {[
            { who: t.you, n: myAnt },
            { who: t.friend, n: friendAnt },
          ].map(({ who, n }) =>
            n === null ? null : (
              <div key={who} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="font-bold">{who}</span>
                  <span className="num">{fmt(percent, { n })}</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-panel-2" aria-hidden>
                  <div className="h-full rounded-full bg-accent-bg" style={{ width: `${n}%` }} />
                </div>
              </div>
            ),
          )}
          {lead === null ? (
            <Link href={`/${locale}/play/ant`} className="inline-flex min-h-11 items-center gap-1 font-bold">
              {t.antTake} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : (
            <p className="text-muted">
              {lead === 0 ? t.antSame : fmt(lead > 0 ? t.antYou : t.antFriend, { n: Math.abs(lead) })}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
