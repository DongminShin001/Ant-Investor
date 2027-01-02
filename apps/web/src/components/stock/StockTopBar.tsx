import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { ModeToggle } from "../ModeToggle";

/** Back to today, and the Easy / Advanced switch, on top of every stock page. */
export function StockTopBar({ locale, dict }: { locale: string; dict: Dictionary }) {
  const { easy, advanced, viewMode } = dict.common;
  return (
    <div className="col-span-full flex items-center justify-between gap-3">
      <Link href={`/${locale}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="h-4 w-4" aria-hidden /> {dict.nav.today}
      </Link>
      <ModeToggle labels={{ easy, advanced, viewMode }} />
    </div>
  );
}
