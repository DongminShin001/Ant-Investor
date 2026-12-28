"use client";

import { ArrowRight, PenLine } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { fmt } from "@/i18n/config";
import { MAX } from "@/lib/diary-model";
import { useJournal, writeJournal } from "@/lib/journal";
import { useMyIndex } from "@/lib/my-index";

export interface JournalLabels {
  label: string;
  add: string;
  edit: string;
  save: string;
  cancel: string;
  placeholder: string;
}

/** Inline "why I bought" note for one ticker, editable in place. */
export function JournalNote({ ticker, labels }: { ticker: string; labels: JournalLabels }) {
  const journal = useJournal();
  const entry = journal[ticker];
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");

  if (editing) {
    return (
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          writeJournal(ticker, text);
          setEditing(false);
        }}
      >
        <label className="block text-xs font-bold text-faint" htmlFor={`j-${ticker}`}>
          {labels.label} · {ticker}
        </label>
        <textarea
          id={`j-${ticker}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={labels.placeholder}
          maxLength={MAX.reason}
          rows={2}
          className="w-full rounded-xl border border-border bg-panel px-3 py-2 text-sm outline-none focus:border-foreground"
        />
        <div className="flex gap-2">
          <button type="submit" className="min-h-10 rounded-full bg-ink px-4 text-sm font-bold text-on-ink">
            {labels.save}
          </button>
          <button type="button" onClick={() => setEditing(false)} className="min-h-10 rounded-full border border-border px-4 text-sm font-bold">
            {labels.cancel}
          </button>
        </div>
      </form>
    );
  }

  return entry ? (
    <p className="text-sm leading-relaxed text-muted">
      <span className="font-bold text-foreground">{labels.label}: </span>“{entry.text}”{" "}
      <button
        onClick={() => {
          setText(entry.text);
          setEditing(true);
        }}
        className="font-bold text-foreground underline underline-offset-2"
      >
        {labels.edit}
      </button>
    </p>
  ) : (
    <button
      onClick={() => {
        setText("");
        setEditing(true);
      }}
      className="inline-flex min-h-9 items-center gap-1.5 text-sm font-bold text-faint hover:text-foreground"
    >
      <PenLine className="h-4 w-4" aria-hidden /> {labels.add}
    </button>
  );
}

/** On big-move days: the reasons you wrote for the stocks in your index. */
export function JournalOnStormDay({
  locale,
  intl,
  labels,
}: {
  locale: string;
  intl: string;
  labels: { title: string; empty: string; cta: string; written: string };
}) {
  const tickers = useMyIndex();
  const journal = useJournal();
  const notes = tickers.filter((t) => journal[t]).map((t) => ({ ticker: t, ...journal[t] }));

  return (
    <section className="space-y-4 rounded-3xl border border-border bg-cream p-6 sm:p-8">
      <h2 className="text-xl font-black sm:text-2xl">{labels.title}</h2>
      {notes.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-xl text-[15px] leading-relaxed text-muted">{labels.empty}</p>
          <Link
            href={tickers.length ? `/${locale}/my` : `/${locale}/start`}
            className="inline-flex min-h-11 items-center gap-1 rounded-full bg-ink px-5 text-sm font-bold text-on-ink"
          >
            {labels.cta} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {notes.map((n) => (
            <li key={n.ticker} className="space-y-2 rounded-2xl bg-panel p-5">
              <span className="text-sm font-bold text-muted">
                <span className="num">{n.ticker}</span> ·{" "}
                {fmt(labels.written, { date: new Date(`${n.date}T00:00:00Z`).toLocaleDateString(intl, { month: "long", day: "numeric", timeZone: "UTC" }) })}
              </span>
              <p className="text-lg leading-relaxed">“{n.text}”</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
