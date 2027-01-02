// Shared building blocks for the "calm weather report" design.
import { ArrowRight, CloudLightning, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { Trend } from "@/lib/analysis";
import { WEATHER_ICON } from "./Badges";

export function Card({ className = "", id, children }: { className?: string; id?: string; children: React.ReactNode }) {
  return <section id={id} className={`rounded-3xl border border-border bg-panel ${className}`}>{children}</section>;
}

/** Easy and Advanced wording of the same thing. Both are in the page; the reader's choice shows one. */
export function Swap({ easy, adv }: { easy: React.ReactNode; adv: React.ReactNode }) {
  return (
    <>
      <span className="adv:hidden">{easy}</span>
      <span className="easy:hidden">{adv}</span>
    </>
  );
}

/** Page width and side padding. Pages use the whole window; `narrow` is only for long text, quizzes and forms. */
export function Page({ children, narrow = false }: { children: React.ReactNode; narrow?: boolean }) {
  return (
    <div className={`mx-auto w-full ${narrow ? "max-w-3xl" : "max-w-wide xl:px-10"} space-y-8 px-4 pb-16 pt-8 sm:px-8 sm:pt-12`}>
      {children}
    </div>
  );
}

export function PageTitle({ title, intro, children }: { title: string; intro?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-3xl space-y-2.5">
        <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-[44px]">{title}</h1>
        {intro && <p className="text-base leading-relaxed text-muted sm:text-lg">{intro}</p>}
      </div>
      {children}
    </div>
  );
}

export function SectionTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
      <div className="space-y-1">
        <h2 className="text-xl font-black tracking-tight sm:text-2xl">{title}</h2>
        {sub && <p className="text-sm text-faint">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** Small "more →" link next to a section title. */
export function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold hover:text-muted">
      {children} <ArrowRight className="h-4 w-4" aria-hidden />
    </Link>
  );
}

const CHIP: Record<"soft" | "neutral" | "ink" | "good" | "down" | "alert", string> = {
  soft: "bg-soft text-on-soft font-bold",
  neutral: "bg-panel-2 text-muted",
  ink: "bg-ink text-on-ink font-bold",
  good: "bg-up-soft text-up font-bold",
  down: "bg-down-soft text-down font-bold",
  /** Importance (not price direction): always red-ish, whatever the up/down setting. */
  alert: "bg-alert-soft text-alert font-bold",
};

export function Chip({ tone = "neutral", children }: { tone?: keyof typeof CHIP; children: React.ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs ${CHIP[tone]}`}>{children}</span>;
}

/** Big weather symbol for hero cards. Sunny is drawn in the sun color. */
export function WeatherGlyph({ trend, storm = false, className = "h-24 w-24" }: { trend: Trend; storm?: boolean; className?: string }) {
  const Icon: LucideIcon = storm ? CloudLightning : WEATHER_ICON[trend];
  const tone = storm ? "text-accent-bg" : trend === "up" ? "text-accent-bg" : trend === "down" ? "text-down" : "text-faint";
  return <Icon className={`${className} shrink-0 ${tone}`} strokeWidth={1.75} aria-hidden />;
}

/** Five-step scale with a marker (Ant Mood Meter, drawdown zones). */
export function StepScale({ steps, active, marker, label }: { steps: string[]; active: number; marker: number; label: string }) {
  return (
    <div className="relative pt-3.5" role="img" aria-label={label}>
      <span
        className="absolute top-0 h-0 w-0 -translate-x-1/2 border-x-[7px] border-t-[10px] border-x-transparent border-t-foreground"
        style={{ left: `${Math.min(100, Math.max(0, marker))}%` }}
        aria-hidden
      />
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-hidden>
        {steps.map((s, i) => (
          <span
            key={s}
            className={`h-3 ${i === 0 ? "rounded-l-full" : ""} ${i === steps.length - 1 ? "rounded-r-full" : ""} ${i === active ? "bg-accent-bg" : "bg-panel-2"}`}
          />
        ))}
      </div>
      <div className="mt-2 grid gap-1 text-center text-xs text-faint" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-hidden>
        {steps.map((s, i) => (
          <span key={s} className={i === active ? "font-bold text-foreground" : ""}>
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Big two-digit index number used in "01 02 03" lists. */
export function StepNum({ n, strong = false }: { n: number; strong?: boolean }) {
  return <span className={`num text-2xl font-bold ${strong ? "text-foreground" : "text-faint"}`}>{String(n).padStart(2, "0")}</span>;
}
