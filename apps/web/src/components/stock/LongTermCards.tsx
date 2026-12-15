import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmt } from "@/i18n/config";
import type { BigPicture, health as healthFn, HealthStatus, ValueCheck } from "@/lib/analysis";
import { fmtNum, fmtSignedPct, fmtUsd } from "@/lib/format";
import { ValueBadge, WEATHER_ICON } from "../Badges";

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-2xl border border-border bg-panel p-5 shadow-card">
      <h3 className="font-bold">{title}</h3>
      {hint && <p className="text-xs text-faint">{hint}</p>}
      <div className="mt-4 flex-1">{children}</div>
    </section>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "up" | "down" }) {
  return (
    <div>
      <dt className="text-xs text-faint">{label}</dt>
      <dd className={`num mt-0.5 font-semibold ${tone === "up" ? "text-up" : tone === "down" ? "text-down" : ""}`}>{value}</dd>
    </div>
  );
}

/** Trend as weather, distance from the 200-day average, 52-week range. */
export function BigPictureCard({ big, price, dict, intl }: { big: BigPicture; price: number; dict: Dictionary; intl: string }) {
  const w = dict.weather;
  const Weather = WEATHER_ICON[big.trend];
  const long = { up: w.upLong, side: w.sideLong, down: w.downLong }[big.trend];
  const since =
    big.monthsOnSide >= 1
      ? fmt(big.aboveMa200 ? w.aboveFor : w.belowFor, { n: big.monthsOnSide })
      : big.aboveMa200
        ? w.aboveRecent
        : w.belowRecent;
  const tone = (n: number) => (n >= 0 ? "up" : "down");

  return (
    <Card title={dict.stock.bigPicture}>
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-bg/15">
          <Weather className="h-7 w-7 text-accent" aria-hidden />
        </span>
        <div>
          <div className="font-bold">{long}</div>
          <div className="text-xs text-muted">{since}</div>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Stat label={dict.stock.vsMa200} value={fmtSignedPct(big.vsMa200Pct, intl)} tone={tone(big.vsMa200Pct)} />
        <Stat label={dict.stock.change1y} value={fmtSignedPct(big.change1yPct, intl)} tone={tone(big.change1yPct)} />
      </dl>
      <div className="mt-4">
        <div className="text-xs text-faint">{dict.stock.range52}</div>
        <div className="relative mt-2 h-1.5 rounded-full bg-panel-2">
          <span className="absolute inset-y-0 left-0 rounded-full bg-accent-bg/50" style={{ width: `${Math.round(big.pos52 * 100)}%` }} />
          <span
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-panel bg-foreground"
            style={{ left: `${Math.round(big.pos52 * 100)}%` }}
            title={fmtUsd(price, intl)}
          />
        </div>
        <div className="num mt-1.5 flex justify-between text-xs text-muted">
          <span>{fmtUsd(big.low52, intl)}</span>
          <span>{fmtUsd(big.high52, intl)}</span>
        </div>
      </div>
    </Card>
  );
}

/** Price compared with the company's own history. */
export function ValueCard({ v, dict, intl }: { v: ValueCheck; dict: Dictionary; intl: string }) {
  const d = dict.value;
  return (
    <Card title={d.title} hint={d.hint}>
      <ValueBadge level={v.level} label={d.labels[v.level]} />
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <Stat label={d.vsAvg1y} value={fmtSignedPct(v.vsAvg1yPct, intl)} />
        <Stat label={d.fromHigh} value={fmtSignedPct(v.fromHighPct, intl)} />
        <Stat label={d.pe} value={fmtNum(v.pe, intl, 1)} />
        <Stat label={d.peAvg} value={fmtNum(v.peAvg5y, intl, 1)} />
      </dl>
    </Card>
  );
}

const HEALTH_CLS: Record<HealthStatus, string> = {
  good: "bg-accent-bg/15 text-accent",
  ok: "bg-panel-2 text-muted",
  weak: "bg-up-soft text-up",
};

/** Is the business itself doing well? */
export function HealthCard({ h, dict, intl }: { h: ReturnType<typeof healthFn>; dict: Dictionary; intl: string }) {
  const d = dict.health;
  const rows = [
    { label: d.growth, value: fmtSignedPct(h.growth.value, intl, 0), status: h.growth.status },
    { label: d.margin, value: `${fmtNum(h.margin.value, intl, 0)}%`, status: h.margin.status },
    { label: d.debt, value: fmtNum(h.debt.value, intl, 1), status: h.debt.status },
  ];
  return (
    <Card title={d.title} hint={d.hint}>
      <ul className="space-y-2.5">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2 text-sm">
            <span className="text-muted">{r.label}</span>
            <span className="num ml-auto font-semibold">{r.value}</span>
            <span className={`w-16 rounded-md px-2 py-0.5 text-center text-xs font-semibold ${HEALTH_CLS[r.status]}`}>
              {d.status[r.status]}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
