import Link from "next/link";
import { connection } from "next/server";
import { LOCALE_META } from "@/i18n/config";
import { getI18n } from "@/i18n/dictionaries";
import BANK from "@/content/why-quiz.json";
import { whyNumber, whyQuestion } from "@/lib/why";
import { Card } from "../ui";
import { WhyQuiz } from "./WhyQuiz";

/** How many earlier questions to link to. */
const EARLIER = 7;

/**
 * Question `n`, or today's. Must sit inside <Suspense>: "today" is only known when someone visits.
 * Only the asked question is sent to the browser, so tomorrow's stays a secret.
 */
export async function WhyToday({ n }: { n?: string }) {
  await connection();
  const { locale, dict } = await getI18n();
  const t = dict.play.why;
  const today = whyNumber(new Date());
  const number = n === undefined ? today : Number(n);
  const out = Number.isInteger(number) && number >= 1 && number <= today;
  const earlier = Array.from({ length: Math.min(EARLIER, today - 1) }, (_, i) => today - 1 - i);

  return (
    <>
      {out ? (
        <WhyQuiz
          key={number}
          q={whyQuestion(BANK, number, locale)}
          isToday={number === today}
          locale={locale}
          intl={LOCALE_META[locale].intl}
          brand={dict.meta.title}
          t={t}
          result={dict.play.result}
          next={dict.play.ant.next}
        />
      ) : (
        <Card className="space-y-3 p-6 sm:p-8">
          <h1 className="text-2xl font-black">{t.notYet}</h1>
          <p className="text-muted">{t.tomorrow}</p>
          <Link href={`/${locale}/play/why`} className="inline-flex min-h-11 items-center font-bold underline">
            {t.today}
          </Link>
        </Card>
      )}
      {earlier.length > 0 && (
        <nav className="space-y-3" aria-labelledby="earlier">
          <h2 id="earlier" className="font-black">
            {t.earlier}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {earlier.map((e) => (
              <li key={e}>
                <Link
                  href={`/${locale}/play/why/${e}`}
                  aria-current={e === number ? "page" : undefined}
                  className="num inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border bg-panel px-4 font-bold hover:border-foreground aria-[current]:border-foreground"
                >
                  #{e}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}

/** Same height as the question, so nothing jumps when it arrives. */
export async function WhyLoading() {
  const { dict } = await getI18n();
  return (
    <section className="flex min-h-[32rem] items-center justify-center rounded-3xl border border-border bg-panel p-8 text-muted" role="status">
      {dict.play.why.loading}
    </section>
  );
}
