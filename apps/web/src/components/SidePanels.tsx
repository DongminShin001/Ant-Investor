import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmtMarketTime } from "@/lib/format";
import { SAMPLE_CALENDAR, SAMPLE_MACRO, SAMPLE_MOOD_SCORE } from "@/lib/sample-data";

export function Panel({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-panel p-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint && <span className="text-[10px] uppercase tracking-wider text-faint">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

export function MoodMeter({ dict }: { dict: Dictionary }) {
  const score = SAMPLE_MOOD_SCORE;
  // Semicircle gauge: score 0..100 maps to angle 180°..0°.
  const angle = Math.PI * (1 - score / 100);
  const [cx, cy, r] = [100, 100, 80];
  const nx = cx + Math.cos(angle) * (r - 14);
  const ny = cy - Math.sin(angle) * (r - 14);
  return (
    <Panel title={dict.mood.title} hint={dict.common.sample}>
      <svg viewBox="0 0 200 112" className="mx-auto w-full max-w-[220px]" role="img" aria-label={`${score}/100 ${dict.sample.moodLabel}`}>
        <defs>
          <linearGradient id="mood" x1="0" x2="1">
            <stop offset="0%" stopColor="var(--down)" />
            <stop offset="50%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--up)" />
          </linearGradient>
        </defs>
        <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="url(#mood)" strokeWidth={12} strokeLinecap="round" />
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="var(--foreground)" strokeWidth={3} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={5} fill="var(--foreground)" />
      </svg>
      <div className="-mt-1 text-center">
        <div className="num text-3xl font-bold">{score}</div>
        <div className="text-sm font-semibold text-accent">{dict.sample.moodLabel}</div>
        <div className="mt-2 flex justify-between gap-1 text-[10px] text-faint">
          {dict.mood.steps.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <p className="mt-3 text-left text-xs text-muted">{dict.mood.about}</p>
      </div>
    </Panel>
  );
}

export function MacroPanel({ dict }: { dict: Dictionary }) {
  return (
    <Panel title={dict.macro.title} hint={dict.common.sample}>
      <ul className="space-y-3">
        {SAMPLE_MACRO.map((m) => (
          <li key={m.key}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="text-muted">{dict.sample.macro[m.key].name}</span>
              <span className="num shrink-0 font-semibold">{m.value}</span>
            </div>
            <p className="text-xs text-faint">{dict.sample.macro[m.key].note}</p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const IMPACT_STYLE = {
  high: "bg-up-soft text-up",
  medium: "bg-accent/15 text-accent",
  low: "bg-panel-2 text-muted",
};

export function CalendarPanel({ dict, intl }: { dict: Dictionary; intl: string }) {
  return (
    <Panel title={dict.calendar.title} hint={dict.common.sample}>
      <ul className="divide-y divide-border">
        {SAMPLE_CALENDAR.map((e) => {
          const t = fmtMarketTime(e.date, intl);
          return (
            <li key={e.key} className="flex items-center gap-3 py-2 text-sm first:pt-0 last:pb-0">
              <div className="w-16 shrink-0 text-xs">
                <div className="font-semibold">{t.day}</div>
                <div className="text-faint">{t.time}</div>
              </div>
              <span className="flex-1">{dict.sample.calendar[e.key]}</span>
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${IMPACT_STYLE[e.impact]}`}>
                {dict.calendar.impact[e.impact]}
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

export function TodaysWord({ dict, locale }: { dict: Dictionary; locale: string }) {
  const term = dict.learn.terms.shortCovering;
  return (
    <Panel title={`🎓 ${dict.home.todaysWord}`}>
      <p className="font-semibold">{term.term}</p>
      <p className="mt-1 text-sm text-muted">{term.short}</p>
      <Link href={`/${locale}/learn`} className="mt-2 inline-block text-xs font-semibold text-accent hover:underline">
        {dict.home.learnMore} →
      </Link>
    </Panel>
  );
}

export function ProTeaser({ dict }: { dict: Dictionary }) {
  return (
    <section className="rounded-xl border border-accent/30 bg-accent/5 p-4">
      <h3 className="text-sm font-semibold text-accent">{dict.pro.title}</h3>
      <ul className="mt-2 space-y-1 text-xs text-muted">
        {dict.pro.items.map((it) => (
          <li key={it}>• {it}</li>
        ))}
      </ul>
    </section>
  );
}
