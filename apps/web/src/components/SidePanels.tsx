import { SAMPLE_CALENDAR, SAMPLE_MACRO, SAMPLE_MOOD } from "@/lib/sample-data";

function Panel({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-panel p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint && <span className="text-[10px] uppercase tracking-wider text-faint">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

const MOOD_STEPS = ["Scared", "Nervous", "Calm", "Confident", "Overexcited"];

export function MoodMeter() {
  const { score, label } = SAMPLE_MOOD;
  // Semicircle gauge: score 0..100 maps to angle 180°..0°.
  const angle = Math.PI * (1 - score / 100);
  const cx = 100;
  const cy = 100;
  const r = 80;
  const nx = cx + Math.cos(angle) * (r - 12);
  const ny = cy - Math.sin(angle) * (r - 12);
  return (
    <Panel title="Ant Mood Meter" hint="sample">
      <svg viewBox="0 0 200 112" className="mx-auto w-full max-w-[240px]" role="img" aria-label={`Market mood ${score} of 100: ${label}`}>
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
        <div className="text-sm font-semibold text-accent">{label}</div>
        <div className="mt-2 flex justify-between text-[10px] text-faint">
          {MOOD_STEPS.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <p className="mt-3 text-left text-xs text-muted">
          Our own score from market swings (VIX), momentum and how many stocks are rising.
        </p>
      </div>
    </Panel>
  );
}

export function MacroPanel() {
  return (
    <Panel title="Macro at a glance" hint="sample">
      <ul className="space-y-3">
        {SAMPLE_MACRO.map((m) => (
          <li key={m.name}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-muted">{m.name}</span>
              <span className="num font-semibold">{m.value}</span>
            </div>
            <p className="text-xs text-faint">{m.note}</p>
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

export function CalendarPanel() {
  return (
    <Panel title="This week's calendar" hint="sample">
      <ul className="divide-y divide-border">
        {SAMPLE_CALENDAR.map((e) => (
          <li key={e.event} className="flex items-center gap-3 py-2 text-sm first:pt-0 last:pb-0">
            <div className="w-14 shrink-0 text-xs">
              <div className="font-semibold">{e.day}</div>
              <div className="text-faint">{e.time}</div>
            </div>
            <span className="flex-1">{e.event}</span>
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${IMPACT_STYLE[e.impact]}`}>
              {e.impact}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function ProTeaser() {
  return (
    <section className="rounded-xl border border-accent/30 bg-accent/5 p-4">
      <h3 className="text-sm font-semibold text-accent">Ant Pro · coming soon</h3>
      <ul className="mt-2 space-y-1 text-xs text-muted">
        <li>• Full &quot;why it moved&quot; history on every chart</li>
        <li>• Unlimited watchlist + instant big-move alerts</li>
        <li>• Morning brief of your stocks</li>
        <li>• No ads</li>
      </ul>
    </section>
  );
}
