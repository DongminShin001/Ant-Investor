import { ExternalLink } from "lucide-react";
import type { Filing } from "@/content/types";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmtMarketDay } from "@/lib/format";
import { NotReady } from "../ContentStatus";
import { MoreList } from "../MoreList";
import { Card, SectionTitle } from "../ui";

const SHOWN = 5;
/** Rows before "Show all". */
const SHOWN_FIRST = 2;

/** What a filing is about, from fixed texts per form and 8-K item: nothing here is written by AI. */
function meaning(f: Filing, t: Dictionary["filings"]): string[] {
  if (f.form !== "8-K") return [t.forms[f.form]];
  const items: Record<string, string> = t.items;
  const known = f.items.flatMap((i) => items[i] ?? []);
  return known.length > 0 ? known : [t.otherItem];
}

/** The company's latest SEC filings in plain words. */
export function FilingsCard({ filings, dict, intl }: { filings: Filing[] | null; dict: Dictionary; intl: string }) {
  const t = dict.filings;
  return (
    <Card className="space-y-3 self-start p-5 sm:p-8">
      <SectionTitle title={t.title} sub={t.hint} />
      {!filings ? (
        <NotReady dict={dict} />
      ) : filings.length === 0 ? (
        <p className="text-sm text-muted">{t.empty}</p>
      ) : (
        <MoreList
          phone={SHOWN_FIRST}
          desktop={SHOWN_FIRST}
          labels={{ all: fmt(dict.common.showAll, { n: Math.min(filings.length, SHOWN) }), less: dict.common.less }}
          items={filings.slice(0, SHOWN).map((f) => ({
            key: `${f.form}-${f.filedAt}-${f.url}`,
            node: (
              <div className="py-3">
                {meaning(f, t).map((line) => (
                  <p key={line} className="text-[15px] font-medium">
                    {line}
                  </p>
                ))}
                <p className="flex items-center gap-3 text-xs text-faint">
                  <span>
                    {fmtMarketDay(f.filedAt, intl)}
                    <span className="easy:hidden"> · {f.form}</span>
                  </span>
                  <a href={f.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-bold text-foreground hover:text-muted">
                    {t.original} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </a>
                </p>
              </div>
            ),
          }))}
        />
      )}
      <p className="text-xs text-faint">{t.source}</p>
    </Card>
  );
}
