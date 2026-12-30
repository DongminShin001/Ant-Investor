"use client";

import { AlertTriangle } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { errorText } from "@/i18n/dictionaries/error";
import { reportCrash } from "@/lib/report-crash";

// Error boundaries are client components, so they pick the strings by URL language.
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  useEffect(() => reportCrash(error, true), [error]);
  const c = errorText[lang === "ko" ? "ko" : "en"];
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
      <AlertTriangle className="h-10 w-10 text-accent" aria-hidden />
      <h1 className="text-xl font-bold">{c.title}</h1>
      <p className="text-sm text-muted">{c.body}</p>
      <button onClick={reset} className="mt-2 rounded-xl bg-accent-bg px-5 py-2.5 text-sm font-bold text-on-accent">
        {c.retry}
      </button>
    </div>
  );
}
