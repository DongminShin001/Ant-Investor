import { getI18n } from "@/i18n/dictionaries";
import { MoreLink, Page, PageTitle } from "../ui";

/** Stands in for pages that are only about prices while SHOW_PRICES is off. */
export async function PricesLater() {
  const { locale, dict } = await getI18n();
  const t = dict.news.later;
  return (
    <Page narrow>
      <PageTitle title={t.title} intro={t.body} />
      <MoreLink href={`/${locale}`}>{t.cta}</MoreLink>
    </Page>
  );
}
