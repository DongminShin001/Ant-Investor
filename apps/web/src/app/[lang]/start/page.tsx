import type { Metadata } from "next";
import { StartFlow } from "@/components/start/StartFlow";
import { Page } from "@/components/ui";
import { getContent } from "@/content";
import { SHOW_PRICES } from "@/content/mode";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/start", title: dict.start.steps[0], description: dict.meta.description, index: false });
}

export default async function StartPage() {
  const { locale, dict } = await getI18n();
  const [tickers, weather] = await Promise.all([getContent("tickers"), getContent("stockWeather")]);
  const trends = Object.fromEntries(Object.entries(weather ?? {}).map(([ticker, w]) => [ticker, w.trend]));
  return (
    <Page>
      <StartFlow locale={locale} available={(tickers ?? []).map((t) => t.ticker)} trends={SHOW_PRICES ? trends : null} labels={{ s: SHOW_PRICES ? dict.start : { ...dict.start, ...dict.news.start }, weather: dict.weather }} />
    </Page>
  );
}
