// Adds one to today's visitor total, at most once a day per browser (see lib/visits.ts).
// It stores no id, address or page, and never calls an AI or a data provider.
import { cookies } from "next/headers";
import { addCount, COUNTING, isOurs } from "@/lib/site-counts";
import { isBot, newYorkDay, nextVisit, VISIT_COOKIE, VISIT_MAX_AGE } from "@/lib/visits";

const answer = (status: number) => new Response(null, { status });

export async function POST(request: Request) {
  if (!isOurs(request)) return answer(415);
  if (!COUNTING || isBot(request.headers.get("user-agent") ?? "")) return answer(204);

  const jar = await cookies();
  const visit = nextVisit(jar.get(VISIT_COOKIE)?.value, newYorkDay(new Date()));
  if (!visit) return answer(204);
  if (!(await addCount("count_visit", { first_week: visit.firstWeek, step: visit.step, new_week: visit.newWeek }))) return answer(502);
  // Set here and not in the browser: Safari forgets what a page's own script saved after 7 days.
  jar.set(VISIT_COOKIE, visit.cookie, { maxAge: VISIT_MAX_AGE, path: "/", sameSite: "lax", secure: true });
  return answer(204);
}
