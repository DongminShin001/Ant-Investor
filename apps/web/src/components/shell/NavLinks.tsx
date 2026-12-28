"use client";

import { Gamepad2, GraduationCap, Home, PieChart, Settings, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = { home: Home, index: PieChart, learn: GraduationCap, play: Gamepad2, settings: Settings } satisfies Record<string, LucideIcon>;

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
export function TopNav({ items, label }: { items: NavItem[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="hidden items-center text-[15px] md:flex lg:gap-1">
      {items.map((it) => {
        const active = isActive(pathname, it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-2 py-2.5 transition lg:px-2.5 xl:px-3.5 ${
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
export function BottomTabs({ items, label }: { items: NavItem[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-panel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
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
