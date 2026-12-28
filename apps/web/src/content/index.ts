// The one door between pages and content that changes over time. map.json lists every
// piece: where it shows, who makes it and how often. Pages never import the stores
// directly (ESLint blocks it), so they look the same in sample mode and real mode.
import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { readLive } from "./live";
import map from "./map.json";
import { IS_SAMPLE, SHOW_PRICES } from "./mode";
import { readSample } from "./sample";
import type { Content, Piece } from "./types";

type MapKey = keyof typeof map;
// Fails the type check when map.json and the Content type list different pieces.
type SameKeys = [Exclude<MapKey, keyof Content>, Exclude<keyof Content, MapKey>] extends [never, never] ? true : never;
const mapMatchesContent: SameKeys = true;
void mapMatchesContent;

/**
 * Read one piece for a known language, or null when it has never been published.
 * Null is part of the type on purpose: every page must say "not ready yet" itself.
 * Pieces made from prices are also null while SHOW_PRICES is off, whatever the database holds.
 * `item` narrows a per-stock piece to one ticker.
 */
export async function readPiece<K extends keyof Content>(key: K, locale: Locale, item?: string): Promise<Piece<K> | null> {
  if (!SHOW_PRICES && map[key].needsPrices) return null;
  return IS_SAMPLE ? readSample(key, locale) : readLive(key, locale, item);
}

/** Read one piece in the current page's language. */
export async function getPiece<K extends keyof Content>(key: K, item?: string): Promise<Piece<K> | null> {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  return readPiece(key, locale, item);
}

/** Like getPiece, when the page does not show the piece's age. */
export async function getContent<K extends keyof Content>(key: K, item?: string): Promise<Content[K] | null> {
  return (await getPiece(key, item))?.value ?? null;
}
