import type { Metadata } from "next";
import { SearchBox } from "@/components/shell/SearchBox";
import { getContent } from "@/content";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/search", title: dict.nav.search, description: dict.meta.description, index: false });
}

export default async function SearchPage() {
  const { locale, dict } = await getI18n();
  const tickers = await getContent("tickers");
  return (
    <div className="mx-auto min-h-[60vh] w-full max-w-2xl px-4 py-6">
      <h1 className="sr-only">{dict.nav.search}</h1>
      <SearchBox
        autoFocus
        items={(tickers ?? []).map(({ ticker, name }) => ({ ticker, name }))}
        locale={locale}
        placeholder={dict.search.placeholder}
        noResults={dict.search.noResults}
        popular={dict.search.popular}
        clear={dict.search.clear}
      />
    </div>
  );
}
