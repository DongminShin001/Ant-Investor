import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { SAMPLE_INDICES } from "@/lib/sample-data";
import { fmtNum } from "@/lib/format";
import { LOCALE_META } from "@/i18n/config";
import { Change } from "../Change";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { TopNav, type NavItem } from "./NavLinks";

export function navItems(locale: Locale, dict: Dictionary): NavItem[] {
  return [
    { href: `/${locale}`, label: dict.nav.today, icon: "📈" },
    { href: `/${locale}/learn`, label: dict.nav.learn, icon: "🎓" },
    { href: `/${locale}/my`, label: dict.nav.myStocks, icon: "⭐", soon: dict.nav.soon },
    { href: `/${locale}/settings`, label: dict.nav.settings, icon: "⚙️" },
  ];
}

export function Header({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
      <div className="bg-accent/10 px-4 py-1 text-center text-[11px] text-accent">{dict.common.sampleBanner}</div>
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
        <Link href={`/${locale}`} className="flex shrink-0 items-center gap-2">
          <span aria-hidden className="text-2xl">🐜</span>
          <span className="leading-tight">
            <span className="block font-extrabold tracking-tight">{dict.meta.title}</span>
            <span className="hidden text-[10px] text-muted lg:block">{dict.brand.slogan}</span>
          </span>
        </Link>
        <TopNav items={navItems(locale, dict)} />
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-[11px] text-faint xl:inline">{dict.common.notRealtime}</span>
          <LanguageSwitcher locale={locale} label={dict.settings.language} />
          <span
            className="hidden rounded-full border border-accent/40 px-3 py-1 text-xs font-semibold text-accent sm:inline"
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
    <div className="overflow-hidden border-t border-border bg-panel">
      <div className="tape flex w-max gap-8 px-4 py-1.5 text-xs">
        {items.map((idx, i) => (
          <span key={i} className="flex items-center gap-2 whitespace-nowrap" aria-hidden={i >= SAMPLE_INDICES.length}>
            <span className="text-muted">{dict.sample.indices[idx.key]}</span>
            <span className="num">{fmtNum(idx.value, intl)}</span>
            <Change pct={idx.changePct} />
          </span>
        ))}
      </div>
    </div>
  );
}

export function Footer({ dict }: { dict: Dictionary }) {
  return (
    <footer className="border-t border-border px-4 pb-24 pt-6 text-xs text-faint md:pb-6">
      <div className="mx-auto max-w-7xl space-y-2">
        <p>{dict.footer.disclaimer}</p>
        <p>
          <a href="https://www.tradingview.com/" className="underline hover:text-muted" target="_blank" rel="noopener noreferrer">
            {dict.footer.charts}
          </a>
        </p>
      </div>
    </footer>
  );
}
