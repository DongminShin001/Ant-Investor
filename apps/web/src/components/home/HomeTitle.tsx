import type { Dictionary } from "@/i18n/dictionaries/en";
import { ModeToggle } from "../ModeToggle";

/** The slogan with the Easy / Advanced switch next to it. */
export function HomeTitle({ dict }: { dict: Dictionary }) {
  const { easy, advanced, viewMode } = dict.common;
  return (
    <div className="col-span-full flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-balance text-2xl font-black leading-tight tracking-tight sm:text-[40px]">{dict.brand.slogan}</h1>
      <ModeToggle labels={{ easy, advanced, viewMode }} />
    </div>
  );
}
