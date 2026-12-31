import { Search } from "lucide-react";
import Link from "next/link";
import { getContent } from "@/content";
import { IS_SAMPLE, SHOW_PRICES } from "@/content/mode";
import { fmt, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { OWNER } from "@/lib/owner";
import { Logo } from "../Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { TopNav, type NavItem } from "./NavLinks";
import { SearchBox } from "./SearchBox";

export function navItems(locale: Locale, dict: Dictionary): NavItem[] {
  return [
    { href: `/${locale}`, label: dict.nav.today, icon: "home" },
    { href: `/${locale}/learn`, label: dict.nav.learn, icon: "learn" },
    { href: `/${locale}/play`, label: dict.nav.play, icon: "play" },
    { href: `/${locale}/my`, label: dict.nav.myIndex, icon: "index" },
    { href: `/${locale}/settings`, label: dict.nav.settings, icon: "settings" },
  ];
}

export async function Header({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const tickers = await getContent("tickers");
  return (
    <header className="sticky top-0 z-20">
      {IS_SAMPLE && <div className="bg-ink px-4 py-2 text-center text-xs text-on-ink">{dict.common.sampleBanner}</div>}
      <div className="border-b border-border bg-panel/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-wide items-center gap-3 px-4 lg:gap-6 sm:px-8 xl:px-10">
          <Link href={`/${locale}`} className="shrink-0" aria-label={dict.meta.title}>
            <Logo title={dict.meta.title} />
          </Link>
          <TopNav items={navItems(locale, dict)} label={dict.nav.main} />
          <div className="ml-auto flex items-center gap-2">
            {SHOW_PRICES && <span className="hidden text-xs text-faint xl:inline">{dict.common.delayed} · {dict.common.notRealTime}</span>}
            <div className="hidden lg:block">
              <SearchBox
                compact
                items={(tickers ?? []).map(({ ticker, name }) => ({ ticker, name }))}
                locale={locale}
                placeholder={`${dict.nav.search}…`}
                noResults={dict.search.noResults}
                popular={dict.search.popular}
                clear={dict.search.clear}
              />
            </div>
            <Link
              href={`/${locale}/search`}
              aria-label={dict.nav.search}
              className="flex h-11 w-11 items-center justify-center rounded-full text-muted hover:bg-panel-2 lg:hidden"
            >
              <Search className="h-5 w-5" />
            </Link>
            <LanguageSwitcher locale={locale} label={dict.settings.language} />
            {SHOW_PRICES && (
              <Link
                href={`/${locale}/pro`}
                className="hidden min-h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-accent-bg px-4 text-sm font-bold text-on-accent hover:opacity-90 sm:inline-flex"
              >
                {dict.nav.pro}
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  return (
    <footer className="border-t border-border px-4 pb-24 pt-8 text-xs text-faint sm:px-8 md:pb-10 xl:px-10">
      <div className="mx-auto max-w-[calc(var(--container-wide)-5rem)] space-y-2">
        <p className="max-w-3xl leading-relaxed">{SHOW_PRICES ? dict.footer.disclaimer : dict.news.disclaimer}</p>
        <p>
          <Link href={`/${locale}/stock-market-today`} className="underline hover:text-muted">
            {dict.market.link}
          </Link>
          {" · "}
          <Link href={`/${locale}/accuracy`} className="underline hover:text-muted">
            {dict.trust.howOften}
          </Link>
        </p>
        <p>
          {SHOW_PRICES && (
            <>
              <a href="https://www.tradingview.com/" className="underline hover:text-muted" target="_blank" rel="noopener noreferrer">
                {dict.footer.charts}
              </a>
              {" · "}
            </>
          )}
          <Link href={`/${locale}/privacy`} className="underline hover:text-muted">
            {dict.me.privacy.link}
          </Link>
          {" · "}
          <Link href={`/${locale}/terms`} className="underline hover:text-muted">
            {dict.terms.link}
          </Link>
          {" · "}
          <Link href={`/${locale}/status`} className="underline hover:text-muted">
            {dict.status.title}
          </Link>
        </p>
        {!IS_SAMPLE && (
          <p className="max-w-3xl leading-relaxed">
            {SHOW_PRICES && (
              <>
                <a href="https://twelvedata.com" className="underline hover:text-muted" target="_blank" rel="noopener noreferrer">
                  {dict.footer.prices}
                </a>
                {" · "}
              </>
            )}
            <a href="https://www.gdeltproject.org/" className="underline hover:text-muted" target="_blank" rel="noopener noreferrer">
              {dict.footer.news}
            </a>
            {" · "}
            <a href="https://www.newyorkfed.org/privacy/termsofuse" className="underline hover:text-muted" target="_blank" rel="noopener noreferrer">
              {dict.footer.official}
            </a>
          </p>
        )}
        <p>{fmt(dict.footer.copyright, { year: OWNER.since, owner: OWNER.name })}</p>
      </div>
    </footer>
  );
}
