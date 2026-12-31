import { IS_SAMPLE } from "@/content/mode";
import { getI18n } from "@/i18n/dictionaries";
import { siteUrl } from "@/lib/site";
import { JsonLd } from "../JsonLd";

/** Tells search engines where the page sits and which day its explanation is about. Never for sample data. */
export async function StockJsonLd({ ticker, name, title, day }: { ticker: string; name: string; title: string; day?: string }) {
  if (IS_SAMPLE) return null;
  const { locale, dict } = await getI18n();
  const home = `${siteUrl()}/${locale}`;
  const url = `${home}/stock/${ticker}`;
  const us = { "@type": "Organization", name: dict.meta.title, url: home };
  return (
    <>
      <JsonLd
        data={{
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: dict.nav.today, item: home },
            { "@type": "ListItem", position: 2, name, item: url },
          ],
        }}
      />
      {day && <JsonLd data={{ "@type": "Article", headline: title, datePublished: day, inLanguage: locale, mainEntityOfPage: url, author: us, publisher: us }} />}
    </>
  );
}
