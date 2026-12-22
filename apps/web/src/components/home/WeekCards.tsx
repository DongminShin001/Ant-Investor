import { getContent } from "@/content";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { NotReady } from "../ContentStatus";
import { MoreLink, SectionTitle, StepNum } from "../ui";

/** "This week's big picture": three short takeaways. */
export async function WeekCards({ dict, locale }: { dict: Dictionary; locale: string }) {
  const lines = await getContent("weekTakeaways");
  return (
    <section className="space-y-4">
      <SectionTitle title={dict.home.weekTitle} action={<MoreLink href={`/${locale}/big-picture`}>{dict.home2.weekMore}</MoreLink>} />
      {!lines && <NotReady dict={dict} />}
      <ol className="grid gap-3 sm:grid-cols-3">
        {lines?.map((line, i) => (
          <li key={i} className="space-y-3 rounded-2xl border border-border bg-panel p-6">
            <StepNum n={i + 1} />
            <p className="text-base font-medium leading-relaxed">{line}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
