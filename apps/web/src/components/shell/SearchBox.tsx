"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { matchesStock } from "@/lib/universe";

export interface SearchItem {
  ticker: string;
  name: string;
}

/** Shown before anything is typed. */
const POPULAR = 8;

/** Ticker / company search with keyboard navigation. */
export function SearchBox({
  items,
  locale,
  placeholder,
  noResults,
  popular,
  clear,
  autoFocus = false,
  compact = false,
}: {
  items: SearchItem[];
  locale: string;
  placeholder: string;
  noResults: string;
  popular: string;
  clear: string;
  autoFocus?: boolean;
  compact?: boolean;
}) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(autoFocus);
  const [active, setActive] = useState(0);

  const query = q.trim();
  const results = query ? items.filter((i) => matchesStock(i, query)) : items.slice(0, POPULAR);
  const go = (t: string) => {
    setOpen(false);
    setQ("");
    router.push(`/${locale}/stock/${t}`);
  };

  return (
    <div className={`relative ${compact ? "w-56" : "w-full"}`}>
      <div className="flex items-center gap-2 rounded-full border border-border bg-panel px-4 focus-within:border-foreground">
        <Search className="h-4 w-4 shrink-0 text-faint" aria-hidden />
        <input
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
          aria-label={placeholder}
          autoFocus={autoFocus}
          value={q}
          placeholder={placeholder}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, results.length - 1));
            else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
            else if (e.key === "Enter" && results[active]) go(results[active].ticker);
            else if (e.key === "Escape") setOpen(false);
          }}
          className={`w-full bg-transparent outline-none placeholder:text-faint ${compact ? "h-10 text-sm" : "h-12 text-base"}`}
        />
        {q && (
          <button onClick={() => setQ("")} aria-label={clear} className="text-faint hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-border bg-panel shadow-xl">
          {!query && <div className="px-3 pt-3 text-xs font-semibold text-faint">{popular}</div>}
          {results.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted">{noResults}</p>
          ) : (
            <ul id={listId} role="listbox" aria-label={placeholder} className="max-h-96 overflow-y-auto py-1">
              {results.map((r, i) => (
                <li key={r.ticker} role="presentation">
                  <Link
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    tabIndex={-1}
                    href={`/${locale}/stock/${r.ticker}`}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      go(r.ticker);
                    }}
                    className={`flex items-center gap-3 px-3 py-2.5 text-sm ${i === active ? "bg-panel-2" : ""}`}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-panel-2 text-[10px] font-bold">
                      {r.ticker.replace(".", "").slice(0, 4)}
                    </span>
                    <span className="num font-bold">{r.ticker}</span>
                    <span className="truncate text-muted">{r.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
