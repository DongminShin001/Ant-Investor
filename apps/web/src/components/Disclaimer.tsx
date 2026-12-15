export function Disclaimer() {
  return (
    <footer className="mt-auto border-t border-border px-4 py-6 text-xs text-faint">
      <div className="mx-auto max-w-7xl space-y-2">
        <p>
          Ant Investor is for education and entertainment only. It is not financial advice. AI
          summaries can be wrong or out of date. Prices are delayed, not real time. Do your own
          research before you buy or sell anything.
        </p>
        <p>
          Charts by{" "}
          <a href="https://www.tradingview.com/" className="underline hover:text-muted" target="_blank" rel="noopener noreferrer">
            TradingView
          </a>{" "}
          Lightweight Charts™.
        </p>
      </div>
    </footer>
  );
}
