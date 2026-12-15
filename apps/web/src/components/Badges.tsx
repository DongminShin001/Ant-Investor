import type { MoveKind, Trend } from "@/lib/analysis";

export const WEATHER_ICON: Record<Trend, string> = { up: "☀️", side: "⛅", down: "🌧️" };

/** Long-term trend shown as weather: sunny = uptrend, cloudy = sideways, rainy = downtrend. */
export function WeatherBadge({ trend, label }: { trend: Trend; label: string }) {
  const tone = trend === "up" ? "text-accent" : trend === "down" ? "text-down" : "text-muted";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-panel-2 px-2 py-0.5 text-[11px] font-semibold ${tone}`}>
      <span aria-hidden>{WEATHER_ICON[trend]}</span>
      {label}
    </span>
  );
}

const KIND_STYLE: Record<MoveKind, string> = {
  news: "border-accent/40 text-accent",
  shortCover: "border-up/50 text-up",
  oversoldBounce: "border-up/40 text-up",
  trendUp: "border-up/40 text-up",
  market: "border-muted/40 text-muted",
  lowVolume: "border-faint/50 text-faint",
  profitTaking: "border-down/40 text-down",
  normal: "border-faint/40 text-faint",
};

const KIND_ICON: Record<MoveKind, string> = {
  news: "📰",
  shortCover: "🩳",
  oversoldBounce: "🏀",
  trendUp: "🚀",
  market: "🌊",
  lowVolume: "🫧",
  profitTaking: "💰",
  normal: "·",
};

/** "What kind of move was this?" label. */
export function KindBadge({ kind, label }: { kind: MoveKind; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${KIND_STYLE[kind]}`}>
      <span aria-hidden>{KIND_ICON[kind]}</span>
      {label}
    </span>
  );
}
