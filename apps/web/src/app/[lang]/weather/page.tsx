import type { Metadata } from "next";
import { Card, MoreLink, Page, PageTitle, Swap, WeatherGlyph } from "@/components/ui";
import { ModeToggle } from "@/components/ModeToggle";
import { getContent } from "@/content";
import { PricesLater } from "@/components/news/PricesLater";
import { SHOW_PRICES } from "@/content/mode";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";
import type { Trend } from "@/lib/analysis";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/weather", title: dict.weatherRules.title, description: dict.weatherRules.intro, index: SHOW_PRICES });
}

const LEVELS: Trend[] = ["up", "side", "down"];

/** How the trend-as-weather label is decided (mirrors bigPicture() in lib/analysis.ts). */
export default async function WeatherRulesPage() {
  if (!SHOW_PRICES) return <PricesLater />;
  const { locale, dict } = await getI18n();
  const r = dict.weatherRules;
  const market = await getContent("marketWeather");
  return (
    <Page>
      <PageTitle title={r.title} intro={<Swap easy={r.easyIntro} adv={r.intro} />}>
        <ModeToggle labels={{ easy: dict.common.easy, advanced: dict.common.advanced, viewMode: dict.common.viewMode }} />
      </PageTitle>

      <div className="grid gap-3 md:grid-cols-3">
        {LEVELS.map((t) => {
          const now = t === market?.trend;
          return (
            <section
              key={t}
              className={`space-y-3 rounded-3xl bg-panel p-6 ${now ? "border-2 border-foreground" : "border border-border"}`}
            >
              <WeatherGlyph trend={t} className="h-12 w-12" />
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-2xl font-black">{dict.weather[t]}</h2>
                {now && <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-bold text-on-ink">{r.current}</span>}
              </div>
              <p className="text-sm font-bold text-muted">
                <Swap easy={dict.weather.easyLong[t]} adv={{ up: dict.weather.upLong, side: dict.weather.sideLong, down: dict.weather.downLong }[t]} />
              </p>
              <p className="text-[15px] leading-relaxed text-muted">
                <Swap easy={r.easyRules[t]} adv={r.rules[t]} />
              </p>
            </section>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3 p-7">
          <h2 className="text-xl font-black">{r.faqStockTitle}</h2>
          <p className="text-[15px] leading-relaxed text-muted">{r.faqStockBody}</p>
          <MoreLink href={`/${locale}/my`}>{r.seeMine}</MoreLink>
        </Card>
        <Card className="space-y-3 p-7">
          <h2 className="text-xl font-black">{r.faqMoodTitle}</h2>
          <p className="text-[15px] leading-relaxed text-muted">
            <Swap easy={r.easyMoodBody} adv={r.faqMoodBody} />
          </p>
        </Card>
      </div>

      <p className="text-sm text-faint">{r.note}</p>
    </Page>
  );
}
