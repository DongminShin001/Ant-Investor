import { ArrowRight, CircleQuestionMark } from "lucide-react";
import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries/en";

/** The way in to the daily question, on the home page and in the playground. */
export function WhyCard({ locale, t, start }: { locale: string; t: Dictionary["play"]["why"]; start: string }) {
  return (
    <Link
      href={`/${locale}/play/why`}
      className="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-3xl bg-ink p-6 text-on-ink ring-accent-bg hover:ring-2 sm:p-8"
    >
      <CircleQuestionMark className="h-12 w-12 shrink-0 text-accent-bg" aria-hidden />
      <span className="min-w-0 flex-[1_1_240px] space-y-1">
        <span className="block text-xl font-black sm:text-2xl">{t.title}</span>
        <span className="block leading-relaxed text-ink-muted">{t.card}</span>
      </span>
      <span className="inline-flex min-h-11 items-center gap-1 rounded-2xl bg-accent-bg px-5 font-bold text-on-accent">
        {start} <ArrowRight className="h-4 w-4" aria-hidden />
      </span>
    </Link>
  );
}
