import { IS_SAMPLE } from "@/content/mode";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { UpdatedAgo } from "./UpdatedAgo";

/** Shown where a piece has not been published yet. Real mode never fills the gap with sample data. */
export function NotReady({ dict }: { dict: Dictionary }) {
  return <p className="text-[15px] leading-relaxed text-muted">{dict.common.notReady}</p>;
}

/** How old a piece is. Real data also warns when it is out of date; sample data never does. */
export function DataAge({ iso, intl, dict }: { iso: string; intl: string; dict: Dictionary }) {
  return <UpdatedAgo iso={iso} intl={intl} prefix={dict.common.delayed} staleLabel={IS_SAMPLE ? undefined : dict.common.stale} />;
}
