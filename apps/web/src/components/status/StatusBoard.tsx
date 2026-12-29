"use client";

import { CircleAlert, CircleCheck, CircleDashed } from "lucide-react";
import { useEffect, useState } from "react";
import type { Content, JobStatus } from "@/content/types";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmtDay } from "@/lib/format";
import { Card, SectionTitle } from "../ui";

type Labels = Dictionary["status"];
type Shown = JobStatus["state"] | "late";

const JOBS: JobStatus["key"][] = ["prices", "market", "numbers", "news", "filings", "health", "why"];

/** A job that stopped running cannot report that itself, so lateness is judged by the reader's clock. */
function shownState(job: JobStatus | undefined, now: number): Shown {
  if (!job) return "off";
  if (job.state === "ok" && job.dueBy && now > Date.parse(job.dueBy)) return "late";
  return job.state;
}

const isBad = (s: Shown) => s === "late" || s === "partial" || s === "failed";

function StateIcon({ state, className }: { state: Shown | null; className: string }) {
  if (state === null || state === "off") return <CircleDashed className={`${className} text-faint`} aria-hidden />;
  // Not the up/down colors: readers can swap those.
  return isBad(state) ? <CircleAlert className={`${className} text-alert`} aria-hidden /> : <CircleCheck className={`${className} text-accent`} aria-hidden />;
}

export function StatusBoard({
  status,
  empty,
  labels: t,
  hidden,
  intl,
}: {
  status: Content["dataStatus"] | null;
  /** Shown instead of a verdict when no job has ever reported. */
  empty: { title: string; body: string };
  labels: Labels;
  /** Jobs this site does not use. */
  hidden: readonly string[];
  intl: string;
}) {
  // The clock and time zone are the reader's, so times appear after the page has loaded.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  const at = (iso: string) =>
    now === null ? "…" : new Date(iso).toLocaleString(intl, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
  const part = (p: string) => (p === "market" ? t.market : p in t.parts ? t.parts[p as keyof Labels["parts"]] : p);
  const parts = (list: string[]) => list.map(part).join(", ");

  const jobs = JOBS.filter((key) => !hidden.includes(key)).map((key) => {
    const job = status?.jobs.find((j) => j.key === key);
    return { key, job, state: now === null && job ? null : shownState(job, now ?? 0) };
  });
  const problems = status?.problems.filter((p) => !hidden.includes(p.job)) ?? [];
  const hasReports = !!status?.jobs.length;
  const bad = jobs.some((j) => j.state && isBad(j.state));
  const verdict = !hasReports ? empty : now === null ? { title: t.checking, body: "" } : bad ? t.bad : t.good;

  return (
    <>
      <Card className="flex items-start gap-4 p-6 sm:p-8">
        <StateIcon state={!hasReports || now === null ? null : bad ? "failed" : "ok"} className="mt-0.5 h-8 w-8 shrink-0" />
        <div className="space-y-1" role="status">
          <p className="text-xl font-black sm:text-2xl">{verdict.title}</p>
          <p className="text-[15px] leading-relaxed text-muted">{verdict.body}</p>
        </div>
      </Card>

      <section className="space-y-4">
        <SectionTitle title={t.jobsTitle} />
        <Card className="divide-y divide-border px-6">
          {jobs.map(({ key, job, state }) => (
            <div key={key} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-4">
              <div className="min-w-0 flex-[1_1_260px] space-y-1">
                <h3 className="font-bold">{t.jobs[key].name}</h3>
                <p className="text-sm leading-relaxed text-faint">{t.jobs[key].what}</p>
                {!!job?.failed.length && (
                  <p className="text-sm font-medium text-alert">
                    {t.notUpdated}: {parts(job.failed)}
                  </p>
                )}
              </div>
              <div className="space-y-1 text-sm sm:text-right">
                <p className="inline-flex items-center gap-1.5 font-bold">
                  <StateIcon state={state} className="h-4 w-4" />
                  {state === null ? t.checking : t.states[state]}
                </p>
                {job && (
                  <p className="text-faint">
                    {t.lastUpdate}: {job.lastSuccess ? at(job.lastSuccess) : t.never}
                    {job.day && (
                      <>
                        <br />
                        {t.dataFrom}: {fmtDay(job.day, intl)}
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>
          ))}
        </Card>
        <p className="text-sm leading-relaxed text-faint">{t.schedule}</p>
      </section>

      {hasReports && (
        <section className="space-y-4">
          <SectionTitle title={t.problemsTitle} />
          {problems.length === 0 ? (
            <p className="text-[15px] text-muted">{t.noProblems}</p>
          ) : (
            <Card className="divide-y divide-border px-6">
              {problems.map((p) => (
                <div key={`${p.job}-${p.start}`} className="space-y-1 py-4">
                  <p className="font-bold">
                    {t.jobs[p.job].name}
                    {p.failed.length > 0 && <span className="font-normal text-muted"> · {parts(p.failed)}</span>}
                  </p>
                  <p className="text-sm text-faint">
                    {at(p.start)} – {p.end ? at(p.end) : <span className="font-bold text-alert">{t.ongoing}</span>}
                  </p>
                </div>
              ))}
            </Card>
          )}
        </section>
      )}
    </>
  );
}
