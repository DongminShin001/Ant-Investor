import { IS_SAMPLE } from "@/content/mode";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { UpdatedAgo } from "./UpdatedAgo";

/** Shown where a piece has not been published yet. Real mode never fills the gap with sample data. */
export function NotReady({ dict }: { dict: Dictionary }) {
  return <p className="text-[15px] leading-relaxed text-muted">{dict.common.notReady}</p>;
}

/** How old a piece is. Real data also warns when it is out of date; sample data never does. */
export function DataAge({ iso, intl, dict }: { iso: string; intl: string; dict: Dictionary }) {
  if (IS_SAMPLE) return <UpdatedAgo iso={iso} intl={intl} prefix={dict.common.delayed} />;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1 text-xs text-faint">
      <UpdatedAgo iso={iso} intl={intl} prefix={dict.common.delayed} staleLabel={dict.common.stale} />
      {/* Their licence asks for this next to the prices. */}
      <a href="https://twelvedata.com" className="underline hover:text-muted" target="_blank" rel="noopener noreferrer">
        {dict.footer.prices}
      </a>
    </span>
  );
}
