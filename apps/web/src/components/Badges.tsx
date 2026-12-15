import {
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

export const WEATHER_ICON: Record<Trend, LucideIcon> = { up: Sun, side: CloudSun, down: CloudRain };
const WEATHER_TONE: Record<Trend, string> = { up: "text-accent", side: "text-muted", down: "text-down" };

export function WeatherIcon({ trend, className = "h-4 w-4" }: { trend: Trend; className?: string }) {
  const Icon = WEATHER_ICON[trend];
  return <Icon className={`${className} ${WEATHER_TONE[trend]}`} aria-hidden />;
}

/** Long-term trend shown as weather: sunny = uptrend, cloudy = sideways, rainy = downtrend. */
export function WeatherBadge({ trend, label }: { trend: Trend; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-panel-2 px-2 py-0.5 text-xs font-medium text-muted">
      <WeatherIcon trend={trend} className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

const KIND: Record<MoveKind, { icon: LucideIcon; cls: string }> = {
  news: { icon: Newspaper, cls: "bg-accent-bg/15 text-accent" },
  shortCover: { icon: Zap, cls: "bg-up-soft text-up" },
  oversoldBounce: { icon: RotateCcw, cls: "bg-up-soft text-up" },
  trendUp: { icon: Rocket, cls: "bg-up-soft text-up" },
  market: { icon: Waves, cls: "bg-panel-2 text-muted" },
  lowVolume: { icon: Feather, cls: "bg-panel-2 text-muted" },
  profitTaking: { icon: HandCoins, cls: "bg-down-soft text-down" },
  normal: { icon: Minus, cls: "bg-panel-2 text-muted" },
};

/** "What kind of move was this?" label. */
export function KindBadge({ kind, label, size = "sm" }: { kind: MoveKind; label: string; size?: "sm" | "md" }) {
  const { icon: Icon, cls } = KIND[kind];
  const sz = size === "md" ? "px-2.5 py-1 text-sm" : "px-2 py-0.5 text-xs";
  return (
    <span className={`inline-flex items-center gap-1 rounded-md font-semibold ${sz} ${cls}`}>
      <Icon className={size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"} aria-hidden />
      {label}
    </span>
  );
}

const VALUE_CLS: Record<ValueLevel, string> = {
  cheap: "bg-down-soft text-down",
  usual: "bg-panel-2 text-muted",
  pricey: "bg-up-soft text-up",
};

export function ValueBadge({ level, label }: { level: ValueLevel; label: string }) {
  return <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${VALUE_CLS[level]}`}>{label}</span>;
}
