import Link from "next/link";
import { SAMPLE_INDICES } from "@/lib/sample-data";
import { Change } from "./Change";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
      <div className="bg-accent/10 px-4 py-1 text-center text-xs text-accent">
        Preview: all prices and explanations are <strong>sample data</strong>, not real market data.
      </div>
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4">
        <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight">
          <span aria-hidden className="text-xl">🐜</span>
          <span>Ant Investor</span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-muted sm:flex">
          <Link href="/" className="text-foreground">Markets</Link>
          <span className="cursor-not-allowed" title="Coming soon">My stocks</span>
          <span className="cursor-not-allowed" title="Coming soon">Learn</span>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden text-xs text-faint md:inline">Delayed data · not real time</span>
          <span
            className="rounded-full border border-accent/40 px-3 py-1 text-xs font-semibold text-accent"
            title="Coming soon"
          >
            Ant Pro
          </span>
        </div>
      </div>
      <TickerTape />
    </header>
  );
}

function TickerTape() {
  // Rendered twice so the CSS animation can loop seamlessly.
  const items = [...SAMPLE_INDICES, ...SAMPLE_INDICES];
  return (
    <div className="overflow-hidden border-t border-border bg-panel">
      <div className="tape flex w-max gap-8 px-4 py-1.5 text-xs">
        {items.map((idx, i) => (
          <span key={i} className="flex items-center gap-2 whitespace-nowrap" aria-hidden={i >= SAMPLE_INDICES.length}>
            <span className="text-muted">{idx.name}</span>
            <span className="num">{idx.value.toLocaleString("en-US")}</span>
            <Change pct={idx.changePct} />
          </span>
        ))}
      </div>
    </div>
  );
}
