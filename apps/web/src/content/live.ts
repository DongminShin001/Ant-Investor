// Reads published pieces from the Supabase table `site_content`, which only the pipeline
// can write. Everything in it has already passed the pipeline's checks.
import { cacheLife } from "next/cache";
import type { Locale } from "@/i18n/config";
import type { Content, Piece } from "./types";

interface Row {
  item: string; // ticker for per-stock pieces, "" for the rest
  value: unknown;
  updated_at: string;
}

/**
 * One database read per piece every 5 minutes, however many visitors there are.
 * Errors are thrown, not turned into "no data": Next.js then keeps serving the last good
 * page and tries again.
 */
async function fetchRows(key: string, locale: Locale, item?: string): Promise<Row[]> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300 });

  const url = process.env.SUPABASE_URL;
  const apikey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !apikey) throw new Error("DATA_MODE=live needs SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.");

  const query = new URLSearchParams({ select: "item,value,updated_at", key: `eq.${key}`, locale: `in.(all,${locale})`, order: "item" });
  if (item) query.set("item", `eq.${item}`);
  const res = await fetch(`${url}/rest/v1/site_content?${query}`, { headers: { apikey } });
  if (!res.ok) throw new Error(`Reading "${key}" from Supabase failed: ${res.status}`);
  return res.json();
}

export async function readLive<K extends keyof Content>(key: K, locale: Locale, item?: string): Promise<Piece<K> | null> {
  const rows = await fetchRows(key, locale, item);
  if (rows.length === 0) return null;
  const value = rows[0].item === "" ? rows[0].value : Object.fromEntries(rows.map((r) => [r.item, r.value]));
  // The oldest row, so a list never looks fresher than its oldest part.
  const updatedAt = rows.map((r) => r.updated_at).sort()[0];
  return { value: value as Content[K], updatedAt };
}
