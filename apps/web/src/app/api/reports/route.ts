// Saves "this explanation looks wrong" reports. The only place a visitor can write anything:
// one insert into a table the site itself cannot read back. It never calls an AI or a data provider.
import { readPiece } from "@/content";
import { IS_SAMPLE, SHOW_PRICES } from "@/content/mode";
import { hasLocale } from "@/i18n/config";
import { parseReport } from "@/lib/report";

const MAX_BODY = 4000;

const answer = (status: number) => new Response(null, { status });

export async function POST(request: Request) {
  if (IS_SAMPLE) return answer(409); // nothing real to report yet
  // Other sites' forms cannot send this content type without the browser asking us first.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return answer(415);
  const body = await request.text();
  if (body.length > MAX_BODY) return answer(413);

  let raw: unknown;
  try {
    raw = JSON.parse(body);
  } catch {
    return answer(400);
  }
  const report = parseReport(raw);
  if (!report || !hasLocale(report.locale)) return answer(400);

  try {
    // Only explanations that are really on the site can be reported (a cached read).
    const texts = await readPiece(SHOW_PRICES ? "stockWhy" : "stockNews", report.locale, report.ticker);
    if (!texts?.value[report.ticker]?.some((w) => w.time === report.day)) return answer(404);

    const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/explanation_reports`, {
      method: "POST",
      headers: {
        apikey: process.env.SUPABASE_PUBLISHABLE_KEY ?? "",
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(report),
    });
    // 409: this device already reported this explanation. For the reader that is a success.
    if (res.ok || res.status === 409) return answer(204);
    console.error(`Saving a report failed: ${res.status}`);
  } catch (e) {
    console.error("Saving a report failed:", e);
  }
  return answer(502);
}
