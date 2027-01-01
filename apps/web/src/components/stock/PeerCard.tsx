import { getContent } from "@/content";
import { fmt, LOCALE_META, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fmtNum, fmtSignedPct, fmtUsd, fmtUsdShort } from "@/lib/format";
import { comparePeers, type Comparison, type Factor } from "@/lib/peers";
import { stockName } from "@/lib/universe";
import { Card, Chip, SectionTitle, Swap } from "../ui";

interface Bar {
  key: string;
  label: string;
  value: number;
  own: boolean;
}

/** One bar per company from a shared zero line; every value is written out, so no tooltip is needed. */
function Bars({ bars, format, title }: { bars: Bar[]; format: (n: number) => React.ReactNode; title: string }) {
  const low = Math.min(0, ...bars.map((b) => b.value));
  const span = Math.max(0, ...bars.map((b) => b.value)) - low || 1;
  const at = (n: number) => ((n - low) / span) * 100;
  return (
    <ul className="space-y-2.5" aria-label={title}>
      {bars.map((b) => (
        <li key={b.key} className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_auto] items-center gap-x-3 text-sm">
          <span className={`truncate ${b.own ? "font-bold" : "text-muted"}`}>{b.label}</span>
          <span className="relative h-5" aria-hidden>
            <span className="absolute inset-y-0 w-px bg-ghost" style={{ left: `${at(0)}%` }} />
            <span
              className={`absolute inset-y-0.5 min-w-0.5 ${b.value < 0 ? "rounded-l" : "rounded-r"} ${b.own ? "bg-accent-bg" : "bg-ghost"}`}
              style={{ left: `${at(Math.min(0, b.value))}%`, width: `${(Math.abs(b.value) / span) * 100}%` }}
            />
          </span>
          <span className={`num min-w-14 text-right ${b.own ? "font-bold" : "text-muted"}`}>{format(b.value)}</span>
        </li>
      ))}
    </ul>
  );
}

/** How a company differs from others in the same business, the biggest difference first. */
export async function PeerCard({ ticker, locale, dict }: { ticker: string; locale: Locale; dict: Dictionary }) {
  const [reports, tickers] = await Promise.all([getContent("stockHealth"), getContent("tickers")]);
  const found = reports && comparePeers(ticker, reports);
  if (!found) return null;
  const t = dict.peers;
  const intl = LOCALE_META[locale].intl;
  const names = new Map(tickers?.map((s) => [s.ticker, stockName(s, locale)]));
  const name = (x: string) => names.get(x) ?? x;
  const group = t.groups[found.group];
  const owedIsEverything = reports[ticker].owedIsEverything;

  const format: Record<Factor, (n: number) => React.ReactNode> = {
    growth: (n) => fmtSignedPct(n, intl, 0),
    margin: (n) => <Swap easy={fmtUsdShort(Math.round(n), intl)} adv={`${fmtNum(n, intl, 1)}%`} />,
    debt: (n) => <Swap easy={fmtUsd(n, intl)} adv={fmtNum(n, intl)} />,
  };
  const wordKey = (f: Factor) => (f === "debt" && owedIsEverything ? "owed" : f);
  const sentence = (c: Comparison) => {
    const other = c.rows.length === 2 ? c.rows.find((r) => r.ticker !== ticker) : undefined;
    const words = t.says[wordKey(c.factor)];
    // "Keeps less" would hide that nothing is left.
    if (c.factor === "margin" && Math.round(c.value) < 0) return fmt(t.loses, { name: name(ticker), loss: fmtUsdShort(Math.round(-c.value), intl) });
    if (other && c.place !== "same") return fmt(c.value > c.middle ? words.pairMore : words.pairLess, { name: name(ticker), other: name(other.ticker) });
    return fmt(words[c.place], { name: name(ticker), n: c.of });
  };
  const bars = (c: Comparison): Bar[] =>
    c.rows.length > 0
      ? c.rows.map((r) => ({ key: r.ticker, label: name(r.ticker), value: r.value, own: r.ticker === ticker }))
      : [
          { key: ticker, label: name(ticker), value: c.value, own: true },
          { key: "middle", label: t.middle, value: c.middle, own: false },
        ];

  return (
    <Card id="peers" className="scroll-mt-28 space-y-5 p-5 sm:space-y-6 sm:p-8">
      <SectionTitle title={fmt(t.title, { name: name(ticker) })} sub={group} />
      <div className="grid gap-x-10 gap-y-7 lg:grid-cols-2 xl:grid-cols-3">
        {found.factors.map((c, i) => {
          const key = wordKey(c.factor);
          return (
            <div key={c.factor} className={`min-w-0 space-y-3 ${i === 0 ? "lg:col-span-2 xl:col-span-1" : ""}`}>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-faint">
                  <Swap easy={t.easy[key]} adv={dict.health[key]} />
                </h3>
                {i === 0 && c.place !== "same" && <Chip tone="soft">{t.biggest}</Chip>}
              </div>
              <p className="text-[17px] font-bold leading-snug xl:min-h-12">{sentence(c)}</p>
              <Bars bars={bars(c)} format={format[c.factor]} title={t.easy[key]} />
            </div>
          );
        })}
      </div>
      <p className="text-xs leading-relaxed text-faint">{t.note}</p>
    </Card>
  );
}
