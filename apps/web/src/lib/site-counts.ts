// Server only: adds to the visitor and crash totals in Supabase. Off on previews and on a
// developer's computer, so only real visits to the real site are counted.
const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY;

export const COUNTING = process.env.VERCEL_ENV === "production" && Boolean(URL_ && KEY);

/** Calls one of the two counting functions in the database. True when it was saved. */
export async function addCount(name: "count_visit" | "count_crash", args: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetch(`${URL_}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: { apikey: KEY ?? "", "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    if (res.ok) return true;
    console.error(`${name} failed: ${res.status}`);
  } catch (e) {
    console.error(`${name} failed:`, e);
  }
  return false;
}

/** Other sites cannot send this content type without the browser asking us first. */
export const isOurs = (request: Request) => request.headers.get("content-type")?.startsWith("application/json") ?? false;
