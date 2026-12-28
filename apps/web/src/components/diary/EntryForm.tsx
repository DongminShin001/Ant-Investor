"use client";

import { useId, useState } from "react";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { addEntry, editEntry, useDiary } from "@/lib/diary";
import { cleanTicker, currentPlan, KINDS, MAX, MOODS, type DiaryEntry, type Kind, type MarketNote, type Mood } from "@/lib/diary-model";
import { fmtDay, fmtSignedPct } from "@/lib/format";
import { useMyIndex } from "@/lib/my-index";
import { INPUT, pill, PRIMARY, SECONDARY } from "../account/controls";
import { Chip } from "../ui";

/** What the app already published, so writing a note never asks an AI. */
export interface MarketFacts {
  sample: boolean;
  /** Latest trading day of each covered stock. `why` is null when there is no explanation. */
  stocks: Record<string, { name: string; day: string; changePct: number; why: string | null }>;
  market: { day: string; text: string } | null;
}

function factsFor(facts: MarketFacts, ticker: string | null): MarketNote | null {
  const s = ticker ? facts.stocks[ticker] : undefined;
  const day = s?.day ?? facts.market?.day;
  if (!day) return null;
  // The market sentence is only kept when it is about the same day as the stock's move.
  const market = facts.market?.day === day ? facts.market.text : null;
  return { day, changePct: s?.changePct ?? null, why: s?.why ?? null, market, sample: facts.sample };
}

export function EntryForm({
  t,
  intl,
  facts,
  today,
  entry,
  onDone,
}: {
  t: Dictionary["me"]["diary"];
  intl: string;
  facts: MarketFacts;
  today: string;
  /** Given when editing. */
  entry?: DiaryEntry;
  onDone: () => void;
}) {
  const id = useId();
  const all = useDiary();
  const mine = useMyIndex();
  const [kind, setKind] = useState<Kind>(entry?.kind ?? "buy");
  const [day, setDay] = useState(entry?.day ?? today);
  const [tickerText, setTickerText] = useState(entry?.ticker ?? "");
  const [reason, setReason] = useState(entry?.reason ?? "");
  const [mood, setMood] = useState<Mood | null>(entry?.mood ?? null);
  const [plan, setPlan] = useState(entry?.plan ?? "");
  const [price, setPrice] = useState(entry?.price ? String(entry.price) : "");
  const [keep, setKeep] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ticker = cleanTicker(tickerText);
  const old = currentPlan(entry ? all.filter((e) => e.id !== entry.id) : all, ticker);
  // When editing, what was attached that day stays; today's facts would not belong to it.
  const said = entry ? null : factsFor(facts, ticker);
  const quick = [...new Set([...mine, ...Object.keys(facts.stocks)])].slice(0, 8);

  return (
    <form
      className="space-y-6 rounded-3xl border border-border bg-panel p-5 sm:p-7"
      onChange={() => setError(null)}
      onSubmit={(ev) => {
        ev.preventDefault();
        if (tickerText.trim() && !ticker) return setError(t.stockBad);
        if (!reason.trim()) return setError(t.reasonNeeded);
        const draft = { kind, day: day || today, ticker, reason, mood, plan, price: Number(price) || null };
        const saved = entry
          ? editEntry(entry.id, { ...draft, reason: reason.trim(), plan: plan.trim() })
          : addEntry({ ...draft, market: keep ? said : null });
        if (saved) onDone();
        else setError(t.saveFailed);
      }}
    >
      <h2 className="text-xl font-black">{entry ? t.editTitle : t.write}</h2>

      <fieldset className="space-y-2.5">
        <legend className="text-sm font-bold">{t.what}</legend>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={pill(kind === k)}>
              {t.kinds[k]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2.5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-bold">
            {t.stock}
            <input
              value={tickerText}
              onChange={(e) => setTickerText(e.target.value)}
              maxLength={12}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className={`${INPUT} num font-normal uppercase`}
            />
          </label>
          <label className="space-y-1.5 text-sm font-bold">
            {t.day}
            <input type="date" value={day} max={today} min="2000-01-01" onChange={(e) => setDay(e.target.value)} className={`${INPUT} num min-w-0 font-normal`} />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          {quick.map((x) => (
            <button key={x} type="button" aria-pressed={ticker === x} onClick={() => setTickerText(ticker === x ? "" : x)} className={`num ${pill(ticker === x)}`}>
              {x}
            </button>
          ))}
        </div>
        <p className="text-xs text-faint">{t.stockHint}</p>
      </div>

      {old && (
        <p className="whitespace-pre-wrap break-words rounded-2xl bg-cream px-4 py-3 text-[15px] leading-relaxed">
          <span className="block text-xs font-bold text-accent">{fmt(t.planNow, { date: fmtDay(old.day, intl) })}</span>
          {old.plan}
        </p>
      )}

      <div className="space-y-1.5">
        <label htmlFor={`${id}-reason`} className="block text-sm font-bold">
          {t.reason}
        </label>
        <textarea
          id={`${id}-reason`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={MAX.reason}
          rows={5}
          placeholder={t.reasonPlaceholder}
          className={INPUT}
        />
        <Counter used={reason.length} max={MAX.reason} intl={intl} />
      </div>

      {said && (said.why || said.market) && (
        <div className="space-y-2.5 rounded-2xl bg-panel-2 p-4">
          <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
            {t.appSaid} · {fmtDay(said.day, intl)}
            {said.sample && <Chip tone="soft">{t.sample}</Chip>}
          </p>
          <p className="text-[15px] leading-relaxed">
            {said.changePct !== null && <span className="num font-bold">{fmtSignedPct(said.changePct, intl)} </span>}
            {said.why} {said.market}
          </p>
          <label className="flex min-h-11 items-center gap-2.5 text-sm font-bold">
            <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="h-5 w-5 accent-[var(--accent-bg)]" />
            {t.keep}
          </label>
          <p className="text-xs text-faint">{t.appSaidHint}</p>
        </div>
      )}

      <fieldset className="space-y-2.5">
        <legend className="text-sm font-bold">{t.mood}</legend>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <button key={m} type="button" aria-pressed={mood === m} onClick={() => setMood(mood === m ? null : m)} className={pill(mood === m)}>
              {t.moods[m]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <label htmlFor={`${id}-plan`} className="block text-sm font-bold">
          {t.plan}
        </label>
        <textarea id={`${id}-plan`} value={plan} onChange={(e) => setPlan(e.target.value)} maxLength={MAX.plan} rows={3} placeholder={t.planPlaceholder} className={INPUT} />
        <Counter used={plan.length} max={MAX.plan} intl={intl} />
      </div>

      {(kind === "buy" || kind === "sell") && (
        <label className="block max-w-60 space-y-1.5 text-sm font-bold">
          {t.price}
          <input type="number" inputMode="decimal" min="0.0001" max="9999999" step="any" value={price} onChange={(e) => setPrice(e.target.value)} className={`${INPUT} num font-normal`} />
        </label>
      )}

      {error && (
        <p role="alert" className="text-sm font-bold text-alert">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className={`${PRIMARY} flex-1`}>
          {t.save}
        </button>
        <button type="button" onClick={onDone} className={SECONDARY}>
          {t.cancel}
        </button>
      </div>
    </form>
  );
}

/** Shown only when it starts to matter. */
function Counter({ used, max, intl }: { used: number; max: number; intl: string }) {
  if (used < max * 0.8) return null;
  return (
    <p className="num text-right text-xs text-faint">
      {used.toLocaleString(intl)} / {max.toLocaleString(intl)}
    </p>
  );
}
