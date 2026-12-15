import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmt } from "@/i18n/config";
import type { BigPicture } from "@/lib/analysis";
import { fmtSignedPct, fmtUsd } from "@/lib/format";
import { WEATHER_ICON } from "../Badges";

/** Long-term view: trend as weather, distance from the 200-day average, 52-week range. */
export function BigPictureCard({ big, price, dict, intl }: { big: BigPicture; price: number; dict: Dictionary; intl: string }) {
  const w = dict.weather;
  const long = { up: w.upLong, side: w.sideLong, down: w.downLong }[big.trend];
  const since =
    big.monthsOnSide >= 1
      ? fmt(big.aboveMa200 ? w.aboveFor : w.belowFor, { n: big.monthsOnSide })
      : big.aboveMa200
        ? w.aboveRecent
        : w.belowRecent;

  return (
    <section className="rounded-xl border border-border bg-gradient-to-br from-panel-2 to-panel p-4">
      <h2 className="text-sm font-semibold">{dict.stock.bigPicture}</h2>
      <div className="mt-3 flex items-center gap-3">
        <span aria-hidden className="text-4xl">{WEATHER_ICON[big.trend]}</span>
        <div>
          <div className="font-bold">
            {w[big.trend]} · {long}
          </div>
          <div className="text-xs text-muted">{since}</div>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-faint">{dict.stock.vsMa200}</dt>
          <dd className={`num font-semibold ${big.vsMa200Pct >= 0 ? "text-up" : "text-down"}`}>
            {fmtSignedPct(big.vsMa200Pct, intl)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-faint">{dict.stock.change1y}</dt>
          <dd className={`num font-semibold ${big.change1yPct >= 0 ? "text-up" : "text-down"}`}>
            {fmtSignedPct(big.change1yPct, intl)}
          </dd>
        </div>
      </dl>

      <div className="mt-4">
        <div className="flex justify-between text-xs text-faint">
          <span>{dict.stock.range52}</span>
        </div>
        <div className="relative mt-2 h-1.5 rounded-full bg-gradient-to-r from-down/60 via-panel-2 to-up/60">
          <span
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground"
            style={{ left: `${Math.round(big.pos52 * 100)}%` }}
            title={fmtUsd(price, intl)}
          />
        </div>
        <div className="num mt-1.5 flex justify-between text-xs text-muted">
          <span>
            {dict.stock.low} {fmtUsd(big.low52, intl)}
          </span>
          <span>
            {dict.stock.high} {fmtUsd(big.high52, intl)}
          </span>
        </div>
      </div>
    </section>
  );
}
