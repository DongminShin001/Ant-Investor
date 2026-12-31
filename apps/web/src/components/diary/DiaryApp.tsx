"use client";

import { Pencil, PenLine, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { useCloud } from "@/lib/cloud";
import { deleteEntry, editEntry, setRules, useDiary, useRules } from "@/lib/diary";
import { dueForReview, KEPT, MAX, trackRecord, visible, type DiaryEntry, type Kept } from "@/lib/diary-model";
import { fmtDay, fmtSignedPct, fmtUsd } from "@/lib/format";
import { useToday } from "@/lib/streak";
import { DANGER, INPUT, pill, PRIMARY, SECONDARY, TEXT_BUTTON } from "../account/controls";
import { Chip } from "../ui";
import { EntryForm, type MarketFacts } from "./EntryForm";

type T = Dictionary["me"]["diary"];

export function DiaryApp({ t, intl, facts }: { t: T; intl: string; facts: MarketFacts }) {
  const all = useDiary();
  const today = useToday();
  const cloud = useCloud();
  const [writing, setWriting] = useState(false);
  const [ticker, setTicker] = useState<string | null>(null);

  const notes = visible(all);
  const tickers = [...new Set(notes.flatMap((e) => e.ticker ?? []))];
  const active = ticker && tickers.includes(ticker) ? ticker : null;
  const shown = active ? notes.filter((e) => e.ticker === active) : notes;
  const due = today ? dueForReview(all, today)[0] : undefined;
  const record = trackRecord(all);

  return (
    <div className="space-y-5 xl:grid xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:items-start xl:gap-x-6 xl:space-y-0">
      <div className="space-y-5">
        <Rules t={t} />

        {writing && today ? (
          <EntryForm t={t} intl={intl} facts={facts} today={today} onDone={() => setWriting(false)} />
        ) : (
          <button type="button" onClick={() => setWriting(true)} className={`${PRIMARY} min-h-14 w-full text-[17px]`}>
            <PenLine className="h-5 w-5" aria-hidden /> {t.write}
          </button>
        )}

        {due && (
          <section className="space-y-4 rounded-3xl border border-border bg-cream p-6">
            <div className="space-y-1">
              <h2 className="text-xl font-black">{t.lookBackTitle}</h2>
              <p className="text-sm text-muted">{t.lookBackHint}</p>
            </div>
            <Note key={due.id} e={due} t={t} intl={intl} facts={facts} today={today} review />
          </section>
        )}

        {notes.length > 0 && (
          <section className="space-y-4 rounded-3xl border border-border bg-panel p-6">
            <div className="space-y-1">
              <h2 className="text-xl font-black">{t.recordTitle}</h2>
              <p className="text-sm text-faint">{t.recordHint}</p>
            </div>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label={t.notes} value={String(record.notes)} />
              <Stat label={t.plansKept} value={record.keptPct === null ? null : `${record.keptPct}%`} empty={t.plansKeptNone} />
              <Stat label={t.scaredSells} value={String(record.scaredSells)} />
              <Stat label={t.fomoBuys} value={String(record.fomoBuys)} />
            </dl>
          </section>
        )}
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-black sm:text-2xl">{t.listTitle}</h2>
        {tickers.length > 1 && (
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={!active} onClick={() => setTicker(null)} className={pill(!active)}>
              {t.all}
            </button>
            {tickers.map((x) => (
              <button key={x} type="button" aria-pressed={active === x} onClick={() => setTicker(x)} className={`num ${pill(active === x)}`}>
                {x}
              </button>
            ))}
          </div>
        )}
        {shown.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-border p-6 text-[15px] text-muted">{t.empty}</p>
        ) : (
          <ul className="space-y-3">
            {shown.map((e) => (
              <li key={e.id} className="rounded-3xl border border-border bg-panel p-5 sm:p-6">
                <Note e={e} t={t} intl={intl} facts={facts} today={today} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="col-span-full px-1 text-xs leading-relaxed text-faint xl:pt-5" aria-live="polite">
        {cloud.status === "in" ? (cloud.sync === "error" ? t.syncError : t.synced) : t.deviceOnly} {t.notAdvice}
      </p>
    </div>
  );
}

function Stat({ label, value, empty }: { label: string; value: string | null; empty?: string }) {
  return (
    <div className="rounded-2xl bg-panel-2 p-4">
      <dt className="text-xs text-faint">{label}</dt>
      <dd className={value === null ? "mt-1 text-xs text-muted" : "num mt-1 text-2xl font-bold"}>{value ?? empty}</dd>
    </div>
  );
}

function Rules({ t }: { t: T }) {
  const rules = useRules();
  const [text, setText] = useState("");
  const full = rules.length >= MAX.rules;
  return (
    <section className="space-y-4 rounded-3xl bg-ink p-6 text-on-ink">
      <div className="space-y-1">
        <h2 className="text-xl font-black text-accent-bg">{t.rulesTitle}</h2>
        <p className="text-sm text-ink-muted">{t.rulesHint}</p>
      </div>
      {rules.length === 0 ? (
        <p className="text-[15px] leading-relaxed">{t.rulesEmpty}</p>
      ) : (
        <ol className="space-y-1">
          {rules.map((r, i) => (
            <li key={r} className="flex items-start gap-3 text-[17px] leading-relaxed">
              <span className="num mt-2 font-bold text-accent-bg">{i + 1}</span>
              <span className="min-w-0 flex-1 break-words py-2">{r}</span>
              <button
                type="button"
                onClick={() => setRules(rules.filter((x) => x !== r))}
                aria-label={`${t.ruleRemove}: ${r}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:text-on-ink"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ol>
      )}
      {full ? (
        <p className="text-sm text-ink-muted">{t.rulesFull}</p>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) setRules([...rules, text]);
            setText("");
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX.rule}
            aria-label={t.rulesTitle}
            placeholder={t.rulePlaceholder}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-ink-line bg-transparent px-3 text-[15px] outline-none placeholder:text-ink-muted focus:border-on-ink"
          />
          <button type="submit" className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-accent-bg px-4 text-sm font-bold text-on-accent">
            <Plus className="h-4 w-4" aria-hidden /> {t.ruleAdd}
          </button>
        </form>
      )}
    </section>
  );
}

const LONG = 220;

function Note({
  e,
  t,
  intl,
  facts,
  today,
  review = false,
}: {
  e: DiaryEntry;
  t: T;
  intl: string;
  facts: MarketFacts;
  today: string | null;
  review?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [sure, setSure] = useState(false);
  // Real mode never shows what was attached while the site ran on made-up data.
  const market = e.market && (!e.market.sample || facts.sample) ? e.market : null;
  const long = e.reason.length + e.plan.length > LONG;

  if (editing && today) return <EntryForm t={t} intl={intl} facts={facts} today={today} entry={e} onDone={() => setEditing(false)} />;

  return (
    <article className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="num font-bold">{e.ticker ?? t.market}</span>
        <Chip tone="ink">{t.kinds[e.kind]}</Chip>
        {e.mood && <Chip>{t.moods[e.mood]}</Chip>}
        {e.price && <span className="num text-xs text-faint">{fmtUsd(e.price, intl)}</span>}
        <time dateTime={e.day} className="ml-auto text-xs text-faint">
          {fmtDay(e.day, intl)}
        </time>
      </div>
      <p className={`whitespace-pre-wrap break-words text-[17px] leading-relaxed ${open || !long ? "" : "line-clamp-3"}`}>{e.reason}</p>
      {e.plan && (
        <p className={`whitespace-pre-wrap break-words rounded-2xl bg-panel-2 px-4 py-3 text-[15px] leading-relaxed ${open || !long || review ? "" : "line-clamp-2"}`}>
          <span className="font-bold">{t.planLabel}: </span>
          {e.plan}
        </p>
      )}
      {long && (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={TEXT_BUTTON}>
          {open ? t.less : t.more}
        </button>
      )}
      {market && (
        <p className="border-l-2 border-border pl-3 text-sm leading-relaxed text-muted">
          <span className="font-bold">
            {t.appSaid} · {fmtDay(market.day, intl)}
            {market.sample && ` · ${t.sample}`}
          </span>
          <br />
          {market.changePct !== null && <span className="num">{fmtSignedPct(market.changePct, intl)} </span>}
          {market.why} {market.market}
        </p>
      )}
      {(review || e.kept) && <Review e={e} t={t} />}
      {!review && (
        <div className="flex flex-wrap items-center gap-x-4">
          {sure ? (
            <>
              <span className="text-sm font-bold">{t.removeSure}</span>
              <button type="button" onClick={() => deleteEntry(e.id)} className={DANGER}>
                {t.remove}
              </button>
              <button type="button" onClick={() => setSure(false)} className={TEXT_BUTTON}>
                {t.cancel}
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setEditing(true)} className={`${TEXT_BUTTON} inline-flex items-center gap-1`}>
                <Pencil className="h-3.5 w-3.5" aria-hidden /> {t.edit}
              </button>
              <button type="button" onClick={() => setSure(true)} className={`${TEXT_BUTTON} inline-flex items-center gap-1`}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden /> {t.remove}
              </button>
            </>
          )}
        </div>
      )}
    </article>
  );
}

/** Looking back on a plan: kept or not, and what I learned. */
function Review({ e, t }: { e: DiaryEntry; t: T }) {
  const [kept, setKept] = useState<Kept | null>(e.kept);
  const [lesson, setLesson] = useState(e.lesson);
  const [open, setOpen] = useState(!e.kept);

  if (!open) {
    return (
      <p className="text-sm leading-relaxed text-muted">
        <span className="font-bold text-foreground">{t.keptQuestion} </span>
        {e.kept && t.kept[e.kept]}
        {e.lesson && (
          <>
            {" · "}
            <span className="font-bold text-foreground">{t.lessonLabel}: </span>
            {e.lesson}
          </>
        )}{" "}
        <button type="button" onClick={() => setOpen(true)} className={TEXT_BUTTON}>
          {t.edit}
        </button>
      </p>
    );
  }
  return (
    <form
      className="space-y-3"
      onSubmit={(ev) => {
        ev.preventDefault();
        if (!kept) return;
        editEntry(e.id, { kept, lesson: lesson.trim() });
        setOpen(false);
      }}
    >
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">{t.keptQuestion}</legend>
        <div className="flex gap-2">
          {KEPT.map((k) => (
            <button key={k} type="button" aria-pressed={kept === k} onClick={() => setKept(k)} className={pill(kept === k)}>
              {t.kept[k]}
            </button>
          ))}
        </div>
      </fieldset>
      {kept && (
        <>
          <label className="block space-y-1.5 text-sm font-bold">
            {t.lesson}
            <textarea value={lesson} onChange={(ev) => setLesson(ev.target.value)} maxLength={MAX.lesson} rows={2} className={`${INPUT} font-normal`} />
          </label>
          <button type="submit" className={SECONDARY}>
            {t.save}
          </button>
        </>
      )}
    </form>
  );
}
