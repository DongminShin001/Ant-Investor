import { ExternalLink } from "lucide-react";
import type { Content, Ticker } from "@/content/types";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { HEALTH_LIMITS, type HealthStatus } from "@/lib/analysis";
import { fmtDay, fmtNum, fmtSignedPct, fmtUsd, fmtUsdShort } from "@/lib/format";
import { NotReady } from "../ContentStatus";
import { Swap } from "../ui";
import { LongTermCard } from "./LongTermCards";

const STATUS_CLS: Record<HealthStatus, string> = {
  good: "bg-accent-bg/15 text-accent",
  ok: "bg-panel-2 text-muted",
  weak: "bg-alert-soft text-alert",
};

type Health = Content["stockHealth"][string];

/** The three questions with this company's answers. */
function healthRows(h: Health, dict: Dictionary, intl: string) {
  const d = dict.health;
  const usd = (n: number) => fmtUsdShort(n, intl);
  const now = usd(h.revenue);
  const grown = Math.round(h.growth.value);
  const pct = fmtNum(Math.abs(h.growth.value), intl, 0);
  return [
    {
      key: "growth",
      status: h.growth.status,
      value: fmtSignedPct(h.growth.value, intl),
      label: d.growth,
      easy: fmt(grown > 0 ? d.easy.grew : grown < 0 ? d.easy.shrank : d.easy.flat, { pct, now }),
      adv: fmt(d.from.growth, { now, before: usd(h.revenueBefore) }),
    },
    {
      key: "margin",
      status: h.margin.status,
      value: `${fmtNum(h.margin.value, intl, 1)}%`,
      label: d.margin,
      easy: fmt(h.margin.value >= 0 ? d.easy.kept : d.easy.lost, { n: fmtUsd(Math.abs(h.margin.value), intl) }),
      adv: fmt(d.from.margin, { profit: usd(h.operatingIncome), now }),
    },
    {
      key: "debt",
      status: h.debt.status,
      value: fmtNum(h.debt.value, intl),
      label: h.owedIsEverything ? d.owed : d.debt,
      easy: fmt(h.owedIsEverything ? d.easy.owes : d.easy.borrowed, { n: fmtUsd(h.debt.value, intl) }),
      adv: fmt(h.owedIsEverything ? d.from.owed : d.from.debt, { owed: usd(h.owed), equity: usd(h.equity) }),
    },
  ] as const;
}

/** The rules, the date and the report the numbers come from. */
function HealthSource({ h, dict, intl }: { h: Health; dict: Dictionary; intl: string }) {
  const d = dict.health;
  const { growth, margin, debt } = HEALTH_LIMITS;
  return (
    <div className="space-y-1 text-xs leading-relaxed text-faint">
      <p className="easy:hidden">
        {fmt(d.rules, {
          growthGood: growth.good,
          growthOk: growth.ok,
          marginGood: margin.good,
          marginOk: margin.ok,
          debtGood: fmtNum(debt.good, intl, 1),
          debtOk: fmtNum(debt.ok, intl, 1),
        })}
      </p>
      <p>{d.sameRules}</p>
      <p className="flex flex-wrap items-center gap-x-3">
        <span>
          {fmt(d.asOf, { date: fmtDay(h.periodEnd, intl) })}
          <span className="easy:hidden"> · {h.form}</span>
        </span>
        <a href={h.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-bold text-foreground hover:text-muted">
          {dict.filings.original} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </a>
      </p>
      <p>{dict.filings.source}</p>
    </div>
  );
}

/** Is the business itself doing well? From the company's newest official report; no prices needed. */
export function HealthCard({ h, noHealth, dict, intl }: { h: Health | null; noHealth: Ticker["noHealth"]; dict: Dictionary; intl: string }) {
  const d = dict.health;
  if (!h) {
    return (
      <LongTermCard title={d.title} hint={d.hint}>
        {noHealth ? <p className="text-[15px] leading-relaxed text-muted">{d.noHealth[noHealth]}</p> : <NotReady dict={dict} />}
      </LongTermCard>
    );
  }
  return (
    <LongTermCard title={d.title} hint={d.hint}>
      <ul className="divide-y divide-border">
        {healthRows(h, dict, intl).map((r) => (
          <li key={r.key} className="space-y-1 py-3 first:pt-0">
            <div className="flex items-center gap-2 text-[15px] font-medium">
              <span className="min-w-0 flex-1">
                <Swap easy={d.ask[r.key]} adv={r.label} />
              </span>
              <span className="num font-semibold easy:hidden">{r.value}</span>
              <span className={`w-16 shrink-0 rounded-md px-2 py-0.5 text-center text-xs font-semibold ${STATUS_CLS[r.status]}`}>{d.status[r.status]}</span>
            </div>
            <p className="text-sm leading-relaxed text-muted">
              <Swap easy={r.easy} adv={r.adv} />
            </p>
          </li>
        ))}
      </ul>
      <HealthSource h={h} dict={dict} intl={intl} />
    </LongTermCard>
  );
}

const WORD_CLS: Record<HealthStatus, string> = { good: "text-accent", ok: "text-foreground", weak: "text-alert" };

/** The same answers side by side in big words, for the top of a stock page without prices. */
export function HealthStats({ h, noHealth, dict, intl }: { h: Health | null; noHealth: Ticker["noHealth"]; dict: Dictionary; intl: string }) {
  const d = dict.health;
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-[17px] font-bold">{d.title}</h2>
        <p className="text-sm text-faint">{d.hint}</p>
      </div>
      {h ? (
        <>
          <dl className="grid gap-5 sm:grid-cols-3 sm:gap-6">
            {healthRows(h, dict, intl).map((r) => (
              <div key={r.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1.5 sm:flex sm:flex-col">
                <dt className="text-sm text-faint sm:min-h-10">
                  <Swap easy={d.ask[r.key]} adv={r.label} />
                </dt>
                <dd className={`text-xl font-bold sm:text-2xl ${WORD_CLS[r.status]}`}>
                  {d.status[r.status]}
                  <span className="num ml-2 text-base text-foreground easy:hidden">{r.value}</span>
                </dd>
                <dd className="col-span-2 text-sm leading-relaxed text-muted">
                  <Swap easy={r.easy} adv={r.adv} />
                </dd>
              </div>
            ))}
          </dl>
          <HealthSource h={h} dict={dict} intl={intl} />
        </>
      ) : noHealth ? (
        <p className="text-[15px] leading-relaxed text-muted">{d.noHealth[noHealth]}</p>
      ) : (
        <NotReady dict={dict} />
      )}
    </div>
  );
}
