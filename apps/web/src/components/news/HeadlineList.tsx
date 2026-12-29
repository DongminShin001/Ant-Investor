import { ExternalLink } from "lucide-react";
import type { DayHeadlines } from "@/content/types";
import { fmt } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmtMarketDay } from "@/lib/format";
import { MoreList } from "../MoreList";

const PHONE_ROWS = 2;

/** News titles as the news sites wrote them, each linking to its article. */
export function HeadlineList({ items, intl, dict }: { items: DayHeadlines["items"]; intl: string; dict: Dictionary }) {
  return (
    <MoreList
      phone={PHONE_ROWS}
      labels={{ all: fmt(dict.common.showAll, { n: items.length }), less: dict.common.less }}
      items={items.map((h) => ({
        key: h.url + h.title,
        node: (
          <a href={h.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-start justify-between gap-3 py-3 hover:text-muted">
            <span className="min-w-0">
              <span className="block text-[15px] font-medium leading-snug">{h.title}</span>
              <span className="block text-xs text-faint">
                {h.source} · {fmtMarketDay(h.publishedAt, intl)}
              </span>
            </span>
            <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-faint" aria-hidden />
          </a>
        ),
      }))}
    />
  );
}
