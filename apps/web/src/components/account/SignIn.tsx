"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { sendCode, verifyCode, type CodeError } from "@/lib/cloud";
import { INPUT, PRIMARY, TEXT_BUTTON } from "./controls";

/** Sign in or sign up: the same two steps, an email address and the code we send there. `terms` is the link text once the terms are in effect. */
export function SignIn({ locale, t, terms }: { locale: string; t: Dictionary["me"]["account"]; terms: string | null }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [age, setAge] = useState(false);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CodeError | null>(null);

  const run = async (job: () => Promise<CodeError | null>, then?: () => void) => {
    setBusy(true);
    setError(null);
    const problem = await job();
    setBusy(false);
    if (problem) setError(problem);
    else then?.();
  };

  return (
    <form
      className="space-y-4 rounded-3xl border border-border bg-panel p-6 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        if (sent) void run(() => verifyCode(email.trim(), code));
        else void run(() => sendCode(email.trim()), () => setSent(true));
      }}
    >
      {!sent ? (
        <>
          <label htmlFor={`${id}-email`} className="block text-sm font-bold">
            {t.email}
          </label>
          <input
            id={`${id}-email`}
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.emailPlaceholder}
            className={INPUT}
          />
          <div className="flex items-start gap-2.5 text-sm leading-relaxed">
            <input id={`${id}-age`} type="checkbox" required checked={age} onChange={(e) => setAge(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent-bg)]" />
            <span>
              <label htmlFor={`${id}-age`}>{terms ? t.ageTerms : t.age}</label>{" "}
              {terms && (
                <>
                  <Link href={`/${locale}/terms`} className="font-bold underline underline-offset-2">
                    {terms}
                  </Link>
                  {" · "}
                </>
              )}
              <Link href={`/${locale}/privacy`} className="font-bold underline underline-offset-2">
                {t.privacy}
              </Link>
            </span>
          </div>
          <button type="submit" disabled={busy} className={`${PRIMARY} w-full`}>
            {t.send}
          </button>
          <p className="text-center text-xs text-faint">{t.noPassword}</p>
        </>
      ) : (
        <>
          <p className="text-[15px]">{fmt(t.codeSent, { email })}</p>
          <label htmlFor={`${id}-code`} className="block text-sm font-bold">
            {t.code}
          </label>
          <input
            id={`${id}-code`}
            required
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6,10}" // the length is a Supabase setting, 6 to 10
            maxLength={10}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className={`${INPUT} num text-center text-2xl font-bold tracking-[0.4em]`}
          />
          <button type="submit" disabled={busy} className={`${PRIMARY} w-full`}>
            {t.verify}
          </button>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setCode("");
              setError(null);
            }}
            className={`${TEXT_BUTTON} w-full`}
          >
            {t.otherEmail}
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm font-bold text-alert">
          {t.errors[error]}
        </p>
      )}
    </form>
  );
}
