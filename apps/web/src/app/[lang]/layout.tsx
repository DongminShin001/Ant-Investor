import type { Metadata, Viewport } from "next";
import { CloudSync } from "@/components/account/CloudSync";
import { BottomTabs } from "@/components/shell/NavLinks";
import { CountVisit } from "@/components/shell/CountVisit";
import { Footer, Header, navItems } from "@/components/shell/Header";
import { KeepChoices } from "@/components/shell/KeepChoices";
import { ThemeScript } from "@/components/shell/ThemeScript";
import { IS_SAMPLE, SHOW_PRICES } from "@/content/mode";
import { LOCALES } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import { siteUrl } from "@/lib/site";
import { COUNTING } from "@/lib/site-counts";
import "../globals.css";

// Fonts are self-hosted from npm (see globals.css): Noto Sans KR for text, Space Grotesk for numbers.

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return {
    title: { default: `${dict.meta.title} · ${dict.brand.slogan}`, template: `%s · ${dict.meta.title}` },
    description: SHOW_PRICES ? dict.meta.description : dict.news.description,
    metadataBase: new URL(siteUrl()),
    // Made-up prices and reasons must never turn up in search results.
    robots: IS_SAMPLE ? { index: false, follow: false } : undefined,
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1116" },
  ],
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale, dict } = await getI18n();
  return (
    <html
      lang={locale}
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <KeepChoices />
        <Header locale={locale} dict={dict} />
        <main className="flex-1">{children}</main>
        <Footer locale={locale} dict={dict} />
        <CloudSync />
        {COUNTING && <CountVisit />}
        <BottomTabs items={navItems(locale, dict)} label={dict.nav.main} />
      </body>
    </html>
  );
}
