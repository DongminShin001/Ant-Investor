import { Dashboard } from "@/components/Dashboard";
import { Disclaimer } from "@/components/Disclaimer";
import { SAMPLE_STOCKS } from "@/lib/sample-data";

export default function Home() {
  return (
    <>
      <header className="bg-card px-6 py-4 shadow-sm">
        <h1 className="text-xl font-extrabold">🐜 Ant Investor</h1>
        <p className="text-sm text-muted">
          Stock moves explained simply, for everyday investors.
        </p>
      </header>
      <main className="flex-1">
        <Dashboard stocks={SAMPLE_STOCKS} />
      </main>
      <Disclaimer />
    </>
  );
}
