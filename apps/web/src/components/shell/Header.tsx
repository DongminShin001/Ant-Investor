import { Search } from "lucide-react";
import Link from "next/link";
import { LOCALE_META, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { fmtNum } from "@/lib/format";
import { SAMPLE_INDICES, SAMPLE_SEARCH } from "@/lib/sample-data";
import { Change } from "../Change";
import { Logo } from "../Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { TopNav, type NavItem } from "./NavLinks";
import { SearchBox } from "./SearchBox";

export function navItems(locale: Locale, dict: Dictionary): NavItem[] {
  return [
    { href: `/${locale}`, label: dict.nav.today, icon: "home" },
    { href: `/${locale}/my`, label: dict.nav.myIndex, icon: "index" },
    { href: `/${locale}/learn`, label: dict.nav.learn, icon: "learn" },
    { href: `/${locale}/settings`, label: dict.nav.settings, icon: "settings" },
  ];
}

export function Header({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
      <div className="bg-accent-bg/15 px-4 py-1 text-center text-[11px] font-medium text-accent">{dict.common.sampleBanner}</div>
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link href={`/${locale}`} className="shrink-0" aria-label={dict.meta.title}>
          <Logo title={dict.meta.title} slogan={dict.brand.slogan} />
        </Link>
        <TopNav items={navItems(locale, dict)} />
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden lg:block">
            <SearchBox
              compact
              items={SAMPLE_SEARCH}
              locale={locale}
              placeholder={`${dict.nav.search}…`}
              noResults={dict.search.noResults}
              popular={dict.search.popular}
            />
          </div>
          <Link
            href={`/${locale}/search`}
            aria-label={dict.nav.search}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-panel-2 lg:hidden"
          >
            <Search className="h-5 w-5" />
          </Link>
          <LanguageSwitcher locale={locale} label={dict.settings.language} />
          <span
            className="hidden rounded-lg bg-accent-bg px-3 py-1.5 text-xs font-bold text-on-accent sm:inline"
            title={dict.nav.soon}
          >
            {dict.nav.pro}
          </span>
        </div>
      </div>
      <TickerTape locale={locale} dict={dict} />
    </header>
  );
}

function TickerTape({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  // Rendered twice so the CSS animation can loop seamlessly.
  const items = [...SAMPLE_INDICES, ...SAMPLE_INDICES];
  const intl = LOCALE_META[locale].intl;
  return (
    <div className="overflow-hidden border-t border-border">
      <div className="tape flex w-max gap-8 px-4 py-1.5 text-xs">
        {items.map((idx, i) => (
          <span key={i} className="flex items-center gap-2 whitespace-nowrap" aria-hidden={i >= SAMPLE_INDICES.length}>
            <span className="text-muted">{dict.sample.indices[idx.key]}</span>
            <span className="num font-medium">{fmtNum(idx.value, intl)}</span>
            <Change pct={idx.changePct} />
          </span>
        ))}
      </div>
    </div>
  );
}

export function Footer({ dict }: { dict: Dictionary }) {
  return (
    <footer className="border-t border-border px-4 pb-24 pt-8 text-xs text-faint md:pb-8">
      <div className="mx-auto max-w-6xl space-y-2">
        <p className="max-w-3xl leading-relaxed">{dict.footer.disclaimer}</p>
        <p>
          <a href="https://www.tradingview.com/" className="underline hover:text-muted" target="_blank" rel="noopener noreferrer">
            {dict.footer.charts}
          </a>
        </p>
      </div>
    </footer>
  );
}
