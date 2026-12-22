import type { Metadata } from "next";
import { StartFlow } from "@/components/start/StartFlow";
import { Page } from "@/components/ui";
import { getContent } from "@/content";
import { getI18n } from "@/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.start.steps[0] };
}

export default async function StartPage() {
  const { locale, dict } = await getI18n();
  const [tickers, weather] = await Promise.all([getContent("tickers"), getContent("stockWeather")]);
  const trends = Object.fromEntries(Object.entries(weather ?? {}).map(([ticker, w]) => [ticker, w.trend]));
  return (
    <Page>
      <StartFlow locale={locale} available={(tickers ?? []).map((t) => t.ticker)} trends={trends} labels={{ s: dict.start, weather: dict.weather }} />
    </Page>
  );
}
