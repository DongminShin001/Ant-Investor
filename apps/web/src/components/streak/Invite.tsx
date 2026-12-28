"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { acceptInvite, CLOUD_READY, INVITE, useCloud, type InviteResult } from "@/lib/cloud";
import { PRIMARY } from "../account/controls";

/** What a friend's link opens. Nothing is shared until the button is pressed. */
export function Invite({ locale, t, closed }: { locale: string; t: Dictionary["me"]["invite"]; closed: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const { status } = useCloud();
  const [result, setResult] = useState<InviteResult | "failed" | null>(null);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(INVITE);
    } catch {}
    const code = params.get("code") ?? saved ?? "";
    if (status !== "in") {
      try {
        localStorage.setItem(INVITE, code);
      } catch {}
      router.push(`/${locale}/account`);
      return;
    }
    setBusy(true);
    try {
      setResult(await acceptInvite(code));
      localStorage.removeItem(INVITE);
    } catch {
      setResult("failed");
    }
    setBusy(false);
  };

  return (
    <section className="space-y-6 rounded-3xl border border-border bg-panel p-6 sm:p-8">
      <p className="text-[17px] leading-relaxed">{t.body}</p>
      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1 rounded-2xl bg-panel-2 p-4">
          <dt className="text-sm font-bold">{t.seesTitle}</dt>
          <dd className="text-sm text-muted">{t.sees}</dd>
        </div>
        <div className="space-y-1 rounded-2xl bg-panel-2 p-4">
          <dt className="text-sm font-bold">{t.neverTitle}</dt>
          <dd className="text-sm text-muted">{t.never}</dd>
        </div>
      </dl>
      {!CLOUD_READY ? (
        <p className="text-[15px] font-bold">{closed}</p>
      ) : result && result !== "failed" ? (
        <div className="space-y-4" aria-live="polite">
          <p className="text-lg font-bold">{t.results[result]}</p>
          <Link href={`/${locale}/streak`} className={PRIMARY}>
            {t.toStreak}
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          <button type="button" onClick={start} disabled={busy || status === "loading"} className={PRIMARY}>
            {status === "in" ? t.accept : t.signIn}
          </button>
          {result === "failed" && (
            <p role="alert" className="text-sm font-bold text-alert">
              {t.results.failed}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
