import { getContent } from "@/content";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { NotReady } from "../ContentStatus";
import { MoreLink, SectionTitle, StepNum } from "../ui";

/** "This week's big picture": three short takeaways. */
export async function WeekCards({ dict, locale }: { dict: Dictionary; locale: string }) {
  const lines = await getContent("weekTakeaways");
  return (
    <section className="space-y-2 sm:space-y-4">
      <SectionTitle title={dict.home.weekTitle} action={<MoreLink href={`/${locale}/big-picture`}>{dict.home2.weekMore}</MoreLink>} />
      {!lines && <NotReady dict={dict} />}
      <ol className="grid max-sm:divide-y max-sm:divide-border max-sm:rounded-3xl max-sm:border max-sm:border-border max-sm:bg-panel max-sm:px-5 sm:grid-cols-3 sm:gap-3">
        {lines?.map((line, i) => (
          <li key={i} className="flex items-baseline gap-3 py-3.5 sm:block sm:space-y-3 sm:rounded-2xl sm:border sm:border-border sm:bg-panel sm:p-6">
            <StepNum n={i + 1} />
            <p className="text-[15px] font-medium leading-snug sm:text-base sm:leading-relaxed">{line}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
