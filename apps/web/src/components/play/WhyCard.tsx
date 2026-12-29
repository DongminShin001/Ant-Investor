import { ArrowRight, CircleQuestionMark } from "lucide-react";
import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries/en";

/** The way in to the daily question, on the home page (`compact`: one line on phones) and in the playground. */
export function WhyCard({ locale, t, start, compact = false }: { locale: string; t: Dictionary["play"]["why"]; start: string; compact?: boolean }) {
  return (
    <Link
      href={`/${locale}/play/why`}
      className={`flex items-center gap-x-5 gap-y-4 rounded-3xl bg-ink text-on-ink ring-accent-bg hover:ring-2 sm:p-8 ${compact ? "p-5 max-sm:gap-x-4" : "flex-wrap p-6"}`}
    >
      <CircleQuestionMark className={`h-12 w-12 shrink-0 text-accent-bg ${compact ? "max-sm:h-9 max-sm:w-9" : ""}`} aria-hidden />
      <span className="min-w-0 flex-[1_1_240px] space-y-1">
        <span className="block text-xl font-black sm:text-2xl">{t.title}</span>
        {compact && <span className="block text-sm text-ink-muted sm:hidden">{t.cardShort}</span>}
        <span className={`block leading-relaxed text-ink-muted ${compact ? "max-sm:hidden" : ""}`}>{t.card}</span>
      </span>
      <span className={`inline-flex min-h-11 shrink-0 items-center gap-1 rounded-2xl bg-accent-bg font-bold text-on-accent ${compact ? "max-sm:min-w-11 max-sm:justify-center sm:px-5" : "px-5"}`}>
        <span className={compact ? "max-sm:sr-only" : ""}>{start}</span> <ArrowRight className="h-4 w-4" aria-hidden />
      </span>
    </Link>
  );
}
