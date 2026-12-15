import type { Metadata } from "next";
import { SearchBox } from "@/components/shell/SearchBox";
import { getI18n } from "@/i18n/dictionaries";
import { SAMPLE_SEARCH } from "@/lib/sample-data";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.nav.search };
}

export default async function SearchPage() {
  const { locale, dict } = await getI18n();
  return (
    <div className="mx-auto min-h-[60vh] w-full max-w-2xl px-4 py-6">
      <SearchBox
        autoFocus
        items={SAMPLE_SEARCH}
        locale={locale}
        placeholder={dict.search.placeholder}
        noResults={dict.search.noResults}
        popular={dict.search.popular}
      />
    </div>
  );
}
