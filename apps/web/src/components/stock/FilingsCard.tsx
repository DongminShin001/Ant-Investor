import { ExternalLink } from "lucide-react";
import type { Filing } from "@/content/types";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmtMarketDay } from "@/lib/format";
import { NotReady } from "../ContentStatus";
import { Card, SectionTitle } from "../ui";

const SHOWN = 5;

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
    <Card className="space-y-4 p-6 sm:p-8">
      <SectionTitle title={t.title} sub={t.hint} />
      {!filings ? (
        <NotReady dict={dict} />
      ) : filings.length === 0 ? (
        <p className="text-sm text-muted">{t.empty}</p>
      ) : (
        <ul className="divide-y divide-border">
          {filings.slice(0, SHOWN).map((f) => (
            <li key={`${f.form}-${f.filedAt}-${f.url}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <div className="min-w-0 flex-[1_1_260px]">
                {meaning(f, t).map((line) => (
                  <p key={line} className="text-[15px] font-medium">
                    {line}
                  </p>
                ))}
                <p className="text-xs text-faint">
                  {fmtMarketDay(f.filedAt, intl)} · {f.form}
                </p>
              </div>
              <a
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 text-xs font-bold hover:text-muted"
              >
                {t.original} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-faint">{t.source}</p>
    </Card>
  );
}
