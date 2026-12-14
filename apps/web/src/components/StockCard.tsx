import type { StockSummary } from "@/lib/types";

export function StockCard({
  stock,
  mode,
}: {
  stock: StockSummary;
  mode: "easy" | "advanced";
}) {
  const up = stock.changePct >= 0;
  return (
    <article className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/5">
      <header className="flex items-baseline justify-between">
        <div>
          <h3 className="text-lg font-semibold">{stock.ticker}</h3>
          <p className="text-sm text-muted">{stock.name}</p>
        </div>
        <span
          className={`text-lg font-bold ${up ? "text-up" : "text-down"}`}
        >
          {up ? "▲" : "▼"} {Math.abs(stock.changePct).toFixed(1)}%
        </span>
      </header>
      <p className="mt-3">{stock.easySummary}</p>
      {mode === "advanced" && (
        <div className="mt-3 border-t border-black/5 pt-3 text-sm">
          <p className="text-muted">{stock.advancedSummary}</p>
          <ul className="mt-2 list-disc pl-5">
            {stock.drivers.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
