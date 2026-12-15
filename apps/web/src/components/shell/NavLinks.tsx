"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  soon?: string;
}

function isActive(pathname: string, href: string) {
  // "/en" is only active on the home page itself.
  return href.split("/").length <= 2 ? pathname === href : pathname.startsWith(href);
}

/** Desktop top navigation. */
export function TopNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-1 text-sm md:flex">
      {items.map((it) =>
        it.soon ? (
          <span key={it.href} className="flex items-center gap-1.5 px-3 py-1.5 text-faint" title={it.soon}>
            {it.label}
            <span className="rounded bg-panel-2 px-1 text-[10px]">{it.soon}</span>
          </span>
        ) : (
          <Link
            key={it.href}
            href={it.href}
            className={`rounded-md px-3 py-1.5 transition ${
              isActive(pathname, it.href) ? "bg-panel-2 font-semibold text-foreground" : "text-muted hover:text-foreground"
            }`}
          >
            {it.label}
          </Link>
        ),
      )}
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
          const active = !it.soon && isActive(pathname, it.href);
          const body = (
            <>
              <span aria-hidden className="text-lg leading-none">{it.icon}</span>
              <span>{it.label}</span>
            </>
          );
          const cls = `flex flex-col items-center gap-1 py-2 text-[11px] ${active ? "text-accent" : it.soon ? "text-faint" : "text-muted"}`;
          return (
            <li key={it.href}>
              {it.soon ? (
                <span className={cls} title={it.soon}>{body}</span>
              ) : (
                <Link href={it.href} className={cls} aria-current={active ? "page" : undefined}>
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
