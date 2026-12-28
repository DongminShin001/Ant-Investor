// Shared looks for the forms on the personal pages.
export const INPUT =
  "w-full rounded-xl border border-border bg-panel px-3 py-2.5 text-[15px] outline-none focus:border-foreground";
export const PRIMARY =
  "inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl bg-ink px-6 font-bold text-on-ink disabled:opacity-50";
export const SECONDARY =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border border-border px-4 text-sm font-bold hover:border-foreground disabled:opacity-50";
export const DANGER =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border border-current px-4 text-sm font-bold text-alert disabled:opacity-50";
export const TEXT_BUTTON = "min-h-11 text-sm font-bold text-faint underline underline-offset-2 hover:text-foreground";
export const pill = (on: boolean) =>
  `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm transition ${
    on ? "border-foreground bg-ink font-bold text-on-ink" : "border-border bg-panel hover:border-foreground"
  }`;
