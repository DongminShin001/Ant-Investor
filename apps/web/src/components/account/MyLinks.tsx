import { CalendarCheck, NotebookPen, Sparkles, UserRound } from "lucide-react";
import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries/en";

const LINKS = [
  { key: "diary", icon: NotebookPen },
  { key: "streak", icon: CalendarCheck },
  { key: "recap", icon: Sparkles },
  { key: "account", icon: UserRound },
] as const;

/** Doors to the personal pages, on top of My stocks. */
export function MyLinks({ locale, t }: { locale: string; t: Dictionary["me"]["links"] }) {
  return (
    <nav className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {LINKS.map(({ key, icon: Icon }) => (
        <Link key={key} href={`/${locale}/${key}`} className="space-y-2 rounded-3xl border border-border bg-panel p-4 hover:border-foreground">
          <Icon className="h-6 w-6 text-accent" aria-hidden />
          <span className="block font-bold">{t[key].title}</span>
          <span className="block text-xs leading-relaxed text-faint">{t[key].body}</span>
        </Link>
      ))}
    </nav>
  );
}
