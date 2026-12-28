"use client";

import { Check, Download, LogOut, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { CLOUD_READY, deleteAccount, INVITE, saveName, setMorningEmail, signOut, syncNow, useCloud } from "@/lib/cloud";
import { diaryStore, rulesStore } from "@/lib/diary";
import { visible } from "@/lib/diary-model";
import { getMyIndex } from "@/lib/my-index";
import { daysStore } from "@/lib/streak";
import { useAccount } from "@/lib/use-account";
import { DANGER, INPUT, PRIMARY, SECONDARY, TEXT_BUTTON } from "./controls";
import { SignIn } from "./SignIn";

type T = Dictionary["me"]["account"];

export function AccountApp({ locale, t, terms }: { locale: string; t: T; terms: string | null }) {
  const { status } = useCloud();
  const router = useRouter();

  // Came here from a friend's link: go back and finish connecting.
  useEffect(() => {
    if (status === "in" && localStorage.getItem(INVITE)) router.replace(`/${locale}/invite`);
  }, [status, router, locale]);

  return (
    <div className="space-y-5">
      {status === "in" ? (
        <SignedIn locale={locale} t={t} />
      ) : (
        <>
          <p className="text-base leading-relaxed text-muted sm:text-lg">{CLOUD_READY ? t.introOut : t.closed}</p>
          {CLOUD_READY && status === "out" && <SignIn locale={locale} t={t} terms={terms} />}
        </>
      )}
      <YourData t={t} />
    </div>
  );
}

const BOX = "space-y-4 rounded-3xl border border-border bg-panel p-6 sm:p-8";

function SignedIn({ locale, t }: { locale: string; t: T }) {
  const cloud = useCloud();
  const { account, failed, reload } = useAccount();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <>
      <section className={BOX}>
        <h2 className="break-words text-lg font-bold">{fmt(t.signedInAs, { email: cloud.email ?? "" })}</h2>
        <p className="flex flex-wrap items-center gap-3 text-sm text-muted" aria-live="polite">
          {t.sync[cloud.sync]}
          {cloud.sync === "error" && (
            <button type="button" onClick={() => void syncNow()} className={TEXT_BUTTON}>
              {t.retry}
            </button>
          )}
        </p>
        {account && <Name t={t} initial={account.name ?? ""} />}
      </section>

      <section className={BOX}>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Mail className="h-5 w-5 text-accent" aria-hidden /> {t.mailTitle}
        </h2>
        <p className="text-[15px] leading-relaxed text-muted">{t.mailBody}</p>
        {account ? (
          <div className="flex flex-wrap items-center gap-3">
            {account.morningEmail && (
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-accent">
                <Check className="h-4 w-4" aria-hidden /> {t.mailOnState}
              </span>
            )}
            <button
              type="button"
              disabled={busy}
              className={account.morningEmail ? SECONDARY : PRIMARY}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  await setMorningEmail(!account.morningEmail, locale);
                  await reload();
                } catch {
                  setError(t.errors.failed);
                }
                setBusy(false);
              }}
            >
              {account.morningEmail ? t.mailOff : t.mailOn}
            </button>
          </div>
        ) : (
          <p className="text-sm text-faint">{failed ? t.loadFailed : t.loading}</p>
        )}
        {error && (
          <p role="alert" className="text-sm font-bold text-alert">
            {error}
          </p>
        )}
      </section>
      <Leave t={t} />
    </>
  );
}

function Name({ t, initial }: { t: T; initial: string }) {
  const [name, setName] = useState(initial);
  const [result, setResult] = useState<"saved" | "failed" | null>(null);
  return (
    <form
      className="space-y-1.5"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await saveName(name);
          setResult("saved");
        } catch {
          setResult("failed");
        }
      }}
    >
      <label className="block space-y-1.5 text-sm font-bold">
        {t.name}
        <span className="flex gap-2">
          <input
            value={name}
            maxLength={24}
            autoComplete="nickname"
            onChange={(e) => {
              setName(e.target.value);
              setResult(null);
            }}
            className={`${INPUT} min-w-0 font-normal`}
          />
          <button type="submit" className={SECONDARY}>
            {t.save}
          </button>
        </span>
      </label>
      <p className="text-xs text-faint" aria-live="polite">
        {result === "saved" ? t.saved : result === "failed" ? t.errors.failed : t.nameHint}
      </p>
    </form>
  );
}

function YourData({ t }: { t: T }) {
  return (
    <section className={BOX}>
      <h2 className="text-lg font-bold">{t.dataTitle}</h2>
      <p className="text-[15px] leading-relaxed text-muted">{t.exportBody}</p>
      <button
        type="button"
        className={SECONDARY}
        onClick={() => {
          const data = { diary: visible(diaryStore.get()), rules: rulesStore.get(), stocks: getMyIndex(), days: daysStore.get() };
          const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
          const a = document.createElement("a");
          a.href = url;
          a.download = "ant-investor-data.json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 10_000);
        }}
      >
        <Download className="h-4 w-4" aria-hidden /> {t.export}
      </button>
    </section>
  );
}

function Leave({ t }: { t: T }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (job: () => Promise<boolean>, message: string) => {
    setBusy(true);
    setError(null);
    if (!(await job())) setError(message);
    setBusy(false);
  };
  return (
    <section className={BOX}>
      <div className="space-y-1.5">
        <button type="button" disabled={busy} onClick={() => run(signOut, t.signOutFailed)} className={SECONDARY}>
          <LogOut className="h-4 w-4" aria-hidden /> {t.signOut}
        </button>
        <p className="text-xs text-faint">{t.signOutHint}</p>
      </div>
      {sure ? (
        <div className="space-y-3 rounded-2xl bg-panel-2 p-4">
          <p className="text-[15px] font-bold leading-relaxed">{t.deleteSure}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={() => run(deleteAccount, t.deleteFailed)} className={DANGER}>
              {t.deleteYes}
            </button>
            <button type="button" onClick={() => setSure(false)} className={SECONDARY}>
              {t.keep}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setSure(true)} className={TEXT_BUTTON}>
          {t.delete}
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm font-bold text-alert">
          {error}
        </p>
      )}
    </section>
  );
}
