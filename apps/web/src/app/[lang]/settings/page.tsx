import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { MoreLink } from "@/components/ui";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/settings", title: dict.settings.title, description: dict.meta.description, index: false });
}

export default async function SettingsPage() {
  const { locale, dict } = await getI18n();
  const s = dict.settings;
  return (
    <div className="mx-auto w-full max-w-wide space-y-6 px-4 pb-16 pt-8 sm:px-8 sm:pt-12 xl:px-10">
      <h1 className="text-3xl font-black tracking-tight sm:text-[44px]">{s.title}</h1>
      <div className="rounded-3xl border border-border bg-panel p-6 sm:p-8">
      <SettingsForm
        locale={locale}
        labels={{
          mode: { easy: dict.common.easy, advanced: dict.common.advanced, viewMode: dict.common.viewMode },
          modeHint: s.modeHint,
          theme: s.theme,
          themes: s.themes,
          colors: s.colors,
          colorsHint: s.colorsHint,
          colorModes: s.colorModes,
          language: s.language,
          savedLocally: s.savedLocally,
        }}
      />
      </div>
      <MoreLink href={`/${locale}/account`}>{dict.me.links.account.title}</MoreLink>
      <p className="px-1 text-sm text-faint">{dict.time.note}</p>
    </div>
  );
}
