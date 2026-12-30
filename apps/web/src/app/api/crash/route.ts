// Saves "a page broke" as a total per day (see lib/crash.ts). No id, address or typed text.
import { browserOf, parseCrash } from "@/lib/crash";
import { addCount, COUNTING, isOurs } from "@/lib/site-counts";
import { isBot } from "@/lib/visits";

const MAX_BODY = 2000;
const answer = (status: number) => new Response(null, { status });

export async function POST(request: Request) {
  if (!isOurs(request)) return answer(415);
  const ua = request.headers.get("user-agent") ?? "";
  if (!COUNTING || isBot(ua)) return answer(204);
  const body = await request.text();
  if (body.length > MAX_BODY) return answer(413);

  let raw: unknown;
  try {
    raw = JSON.parse(body);
  } catch {
    return answer(400);
  }
  const crash = parseCrash(raw);
  if (!crash) return answer(400);
  const release = (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7);
  return answer((await addCount("count_crash", { ...crash, browser: browserOf(ua), release })) ? 204 : 502);
}
