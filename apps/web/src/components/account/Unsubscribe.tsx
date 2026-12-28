"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { PRIMARY } from "./controls";

/** A button, not an automatic stop: mail apps open links in advance to check them. */
export function Unsubscribe({ locale, t }: { locale: string; t: Dictionary["me"]["unsubscribe"] }) {
  const token = useSearchParams().get("token");
  const [state, setState] = useState<"ask" | "busy" | "done" | "failed">("ask");
  return (
    <section className="space-y-4 rounded-3xl border border-border bg-panel p-6 sm:p-8" aria-live="polite">
      {state === "done" ? (
        <p className="text-lg font-bold">{t.done}</p>
      ) : (
        <>
          <p className="text-[15px] text-muted">{token ? t.body : t.bad}</p>
          {token && (
            <button
              type="button"
              disabled={state === "busy"}
              className={PRIMARY}
              onClick={async () => {
                setState("busy");
                const res = await fetch(`/api/unsubscribe?token=${encodeURIComponent(token)}`, { method: "POST" }).catch(() => null);
                setState(res?.ok ? "done" : "failed");
              }}
            >
              {t.button}
            </button>
          )}
          {state === "failed" && <p className="text-sm font-bold text-alert">{t.failed}</p>}
        </>
      )}
      <Link href={`/${locale}/account`} className="block text-sm font-bold underline underline-offset-2">
        {t.account}
      </Link>
    </section>
  );
}
