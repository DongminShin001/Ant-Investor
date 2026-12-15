import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { getI18n } from "@/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.settings.title };
}

export default async function SettingsPage() {
  const { locale, dict } = await getI18n();
  const s = dict.settings;
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6">
      <h1 className="mb-6 text-2xl font-extrabold tracking-tight">⚙️ {s.title}</h1>
      <SettingsForm
        locale={locale}
        labels={{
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
  );
}
