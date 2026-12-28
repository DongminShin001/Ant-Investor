import {
  BadgeCheck,
  CircleHelp,
  CloudRain,
  CloudSun,
  Feather,
  HandCoins,
  Minus,
  Newspaper,
  Rocket,
  RotateCcw,
  Sun,
  Waves,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { MoveKind, Trend, ValueLevel } from "@/lib/analysis";
import type { Basis } from "@/lib/types";

export const WEATHER_ICON: Record<Trend, LucideIcon> = { up: Sun, side: CloudSun, down: CloudRain };
const WEATHER_TONE: Record<Trend, string> = { up: "text-accent-bg", side: "text-faint", down: "text-down" };

export function WeatherIcon({ trend, className = "h-4 w-4" }: { trend: Trend; className?: string }) {
  const Icon = WEATHER_ICON[trend];
  return <Icon className={`${className} ${WEATHER_TONE[trend]}`} aria-hidden />;
}

/** Long-term trend shown as weather: sunny = uptrend, cloudy = sideways, rainy = downtrend. */
export function WeatherBadge({ trend, label }: { trend: Trend; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-panel-2 px-2 py-0.5 text-xs font-medium text-muted">
      <WeatherIcon trend={trend} className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

const KIND: Record<MoveKind, { icon: LucideIcon; cls: string }> = {
  news: { icon: Newspaper, cls: "bg-soft text-on-soft" },
  shortCover: { icon: Zap, cls: "bg-up-soft text-up" },
  oversoldBounce: { icon: RotateCcw, cls: "bg-up-soft text-up" },
  trendUp: { icon: Rocket, cls: "bg-up-soft text-up" },
  market: { icon: Waves, cls: "bg-panel-2 text-muted" },
  lowVolume: { icon: Feather, cls: "bg-panel-2 text-muted" },
  profitTaking: { icon: HandCoins, cls: "bg-down-soft text-down" },
  normal: { icon: Minus, cls: "bg-panel-2 text-muted" },
};

/** The words for a kind of move in both view modes; `dict.diag.kinds` has one per kind. */
export type KindText = { label: string; easyLabel: string };

/** "What kind of move was this?" label. */
export function KindBadge({ kind, text, size = "sm" }: { kind: MoveKind; text: KindText; size?: "sm" | "md" }) {
  const { icon: Icon, cls } = KIND[kind];
  const sz = size === "md" ? "px-2.5 py-1 text-sm" : "px-2 py-0.5 text-xs";
  return (
    <span className={`inline-flex items-center gap-1 rounded-md font-bold ${sz} ${cls}`}>
      <Icon className={size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"} aria-hidden />
      <span className="adv:hidden">{text.easyLabel}</span>
      <span className="easy:hidden">{text.label}</span>
    </span>
  );
}

const VALUE_CLS: Record<ValueLevel, string> = {
  // Not up/down colors: green or red here would read as "buy" or "sell".
  cheap: "bg-panel-2 text-foreground",
  usual: "bg-panel-2 text-muted",
  pricey: "bg-soft text-on-soft",
};

export function ValueBadge({ level, label }: { level: ValueLevel; label: string }) {
  return <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${VALUE_CLS[level]}`}>{label}</span>;
}

const BASIS: Record<Basis, { icon: LucideIcon; cls: string }> = {
  official: { icon: BadgeCheck, cls: "text-foreground" },
  news: { icon: Newspaper, cls: "text-muted" },
  none: { icon: CircleHelp, cls: "text-faint" },
};

/** How sure we can be of an explanation: company filing, news report, or no clear reason. */
export function BasisBadge({ basis, label }: { basis: Basis; label: string }) {
  const { icon: Icon, cls } = BASIS[basis];
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${cls}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
      {label}
    </span>
  );
}
