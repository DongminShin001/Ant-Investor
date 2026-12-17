"use client";

import { GraduationCap, Home, PieChart, Settings, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = { home: Home, index: PieChart, learn: GraduationCap, settings: Settings } satisfies Record<string, LucideIcon>;

export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
}

function isActive(pathname: string, href: string) {
  // "/en" is only active on the home page itself.
  return href.split("/").length <= 2 ? pathname === href : pathname.startsWith(href);
}

/** Desktop top navigation. */
export function TopNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-1 text-[15px] md:flex">
      {items.map((it) => {
        const active = isActive(pathname, it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3.5 py-2.5 transition ${
              active ? "bg-ink font-bold text-on-ink" : "font-medium text-muted hover:bg-panel-2 hover:text-foreground"
            }`}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Mobile bottom tab bar, the same layout the Expo app will use. */
export function BottomTabs({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-panel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-4">
        {items.map((it) => {
          const active = isActive(pathname, it.href);
          const Icon = ICONS[it.icon];
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${
                  active ? "font-bold text-foreground" : "text-faint"
                }`}
              >
                <Icon className={`h-6 w-6 ${active ? "text-foreground" : ""}`} strokeWidth={active ? 2.4 : 2} aria-hidden />
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
