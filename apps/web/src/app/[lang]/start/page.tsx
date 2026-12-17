import type { Metadata } from "next";
import { StartFlow } from "@/components/start/StartFlow";
import { Page } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";
import { getSampleCards, SAMPLE_TICKERS } from "@/lib/sample-data";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.start.steps[0] };
}

export default async function StartPage() {
  const { locale, dict } = await getI18n();
  const trends = Object.fromEntries(getSampleCards(dict).map((c) => [c.ticker, c.trend]));
  return (
    <Page>
      <StartFlow locale={locale} available={SAMPLE_TICKERS} trends={trends} labels={{ s: dict.start, weather: dict.weather }} />
    </Page>
  );
}
