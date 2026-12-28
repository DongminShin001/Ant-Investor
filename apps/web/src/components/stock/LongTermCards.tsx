import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmt } from "@/i18n/config";
import type { BigPicture, health as healthFn, HealthStatus, ValueCheck } from "@/lib/analysis";
import { fmtNum, fmtSignedPct, fmtUsd } from "@/lib/format";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ValueBadge } from "../Badges";
import { Swap, WeatherGlyph } from "../ui";

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col rounded-3xl border border-border bg-panel p-5 sm:p-6">
      <h3 className="text-[17px] font-bold">{title}</h3>
      {hint && <p className="text-xs text-faint">{hint}</p>}
      <div className="mt-4 flex-1">{children}</div>
    </section>
  );
}

function Stat({ label, value, tone, big = false }: { label: React.ReactNode; value: string; tone?: "up" | "down"; big?: boolean }) {
  return (
    <div>
      <div className="text-xs text-faint">{label}</div>
      <div className={`num mt-1 font-semibold ${big ? "text-2xl" : ""} ${tone === "up" ? "text-up" : tone === "down" ? "text-down" : ""}`}>{value}</div>
    </div>
  );
}

/** The stock's long-term weather: trend, 1-year change and range; Advanced adds the 200-day average. */
export function BigPictureCard({ big, price, dict, intl, locale }: { big: BigPicture; price: number; dict: Dictionary; intl: string; locale: string }) {
  const w = dict.weather;
  const long = { up: w.upLong, side: w.sideLong, down: w.downLong }[big.trend];
  const since =
    big.monthsOnSide >= 1
      ? fmt(big.aboveMa200 ? w.aboveFor : w.belowFor, { n: big.monthsOnSide })
      : big.aboveMa200
        ? w.aboveRecent
        : w.belowRecent;
  const tone = (n: number) => (n >= 0 ? "up" : "down");

  return (
    <section className="flex flex-wrap rounded-3xl border border-border bg-panel">
      <div className="flex min-w-0 flex-[2_1_360px] items-center gap-4 p-5 sm:gap-6 sm:p-9">
        <WeatherGlyph trend={big.trend} className="h-16 w-16 sm:h-20 sm:w-20" />
        <div className="space-y-1.5">
          <div className="text-sm font-bold text-accent">{dict.stock.weatherTitle}</div>
          <div className="text-4xl font-black sm:text-5xl leading-none tracking-tighter">{w[big.trend]}</div>
          <div className="text-[15px] text-muted">
            <Swap easy={w.easyLong[big.trend]} adv={`${long} · ${since}`} />
          </div>
          <Link href={`/${locale}/weather`} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold">
            {fmt(dict.home2.whyWeather, { weather: w[big.trend] })} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
      <div className="grid min-w-0 flex-[3_1_460px] grid-cols-2 gap-4 border-t border-border p-5 sm:gap-6 sm:p-9 md:border-l md:border-t-0">
        <div className="easy:hidden">
          <Stat label={dict.stock.vsMa200} value={fmtSignedPct(big.vsMa200Pct, intl)} tone={tone(big.vsMa200Pct)} big />
        </div>
        <Stat label={<Swap easy={dict.stock.change1yEasy} adv={dict.stock.change1y} />} value={fmtSignedPct(big.change1yPct, intl)} tone={tone(big.change1yPct)} big />
        <div className="col-span-2">
          <div className="text-xs text-faint">
            <Swap easy={dict.stock.range52Easy} adv={dict.stock.range52} />
          </div>
          <div className="relative mt-3 h-2 rounded-full bg-panel-2">
            <span className="absolute inset-y-0 left-0 rounded-full bg-accent-bg" style={{ width: `${Math.round(big.pos52 * 100)}%` }} />
            <span
              className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-panel bg-foreground"
              style={{ left: `${Math.round(big.pos52 * 100)}%` }}
              title={fmtUsd(price, intl)}
            />
          </div>
          <div className="num mt-2 flex justify-between text-xs text-muted">
            <span>{fmtUsd(big.low52, intl)}</span>
            <span>{fmtUsd(big.high52, intl)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Price compared with the company's own history. */
export function ValueCard({ v, dict, intl }: { v: ValueCheck; dict: Dictionary; intl: string }) {
  const d = dict.value;
  return (
    <Card title={d.title} hint={d.hint}>
      <ValueBadge level={v.level} label={d.labels[v.level]} />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Stat label={<Swap easy={d.vsAvg1yEasy} adv={d.vsAvg1y} />} value={fmtSignedPct(v.vsAvg1yPct, intl)} />
        <Stat label={<Swap easy={d.fromHighEasy} adv={d.fromHigh} />} value={fmtSignedPct(v.fromHighPct, intl)} />
        <div className="easy:hidden">
          <Stat label={d.pe} value={fmtNum(v.pe, intl, 1)} />
        </div>
        <div className="easy:hidden">
          <Stat label={d.peAvg} value={fmtNum(v.peAvg5y, intl, 1)} />
        </div>
      </div>
    </Card>
  );
}

const HEALTH_CLS: Record<HealthStatus, string> = {
  good: "bg-accent-bg/15 text-accent",
  ok: "bg-panel-2 text-muted",
  weak: "bg-alert-soft text-alert",
};

/** Is the business itself doing well? */
export function HealthCard({ h, dict, intl }: { h: ReturnType<typeof healthFn>; dict: Dictionary; intl: string }) {
  const d = dict.health;
  const rows = [
    { label: d.growth, easy: d.easy.growth, value: fmtSignedPct(h.growth.value, intl, 0), status: h.growth.status },
    { label: d.margin, easy: d.easy.margin, value: `${fmtNum(h.margin.value, intl, 0)}%`, status: h.margin.status },
    { label: d.debt, easy: d.easy.debt, value: fmtNum(h.debt.value, intl, 1), status: h.debt.status },
  ];
  return (
    <Card title={d.title} hint={d.hint}>
      <ul className="space-y-2.5">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 text-muted">
              <Swap easy={r.easy} adv={r.label} />
            </span>
            <span className="num font-semibold easy:hidden">{r.value}</span>
            <span className={`w-16 shrink-0 rounded-md px-2 py-0.5 text-center text-xs font-semibold ${HEALTH_CLS[r.status]}`}>
              {d.status[r.status]}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
