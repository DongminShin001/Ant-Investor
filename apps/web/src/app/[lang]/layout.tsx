import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Noto_Sans_Devanagari } from "next/font/google";
import { BottomTabs } from "@/components/shell/NavLinks";
import { Footer, Header, navItems } from "@/components/shell/Header";
import { ThemeScript } from "@/components/shell/ThemeScript";
import { LOCALES, LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import "../globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-num" });
// Only Hindi pages need Devanagari; Korean and Chinese use the system fonts.
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--font-deva", preload: false });

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return {
    title: { default: `${dict.meta.title} · ${dict.brand.slogan}`, template: `%s · ${dict.meta.title}` },
    description: dict.meta.description,
    alternates: { languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].intl, `/${l}`])) },
  };
}

export const viewport: Viewport = {
  themeColor: "#0b0e14",
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { locale, dict } = await getI18n();
  return (
    <html
      lang={locale}
      className={`${inter.variable} ${mono.variable} ${deva.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <Header locale={locale} dict={dict} />
        <main className="flex-1">{children}</main>
        <Footer dict={dict} />
        <BottomTabs items={navItems(locale, dict)} />
      </body>
    </html>
  );
}
