// The one door between pages and content that changes over time. map.json lists every
// piece: where it shows, who makes it and how often. Pages never import the sample files
// (ESLint blocks it), so switching a piece to real data only touches this folder.
import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import map from "./map.json";
import { readSample } from "./sample";
import type { Content } from "./types";

type MapKey = keyof typeof map;
// Fails the type check when map.json and the Content type list different pieces.
type SameKeys = [Exclude<MapKey, keyof Content>, Exclude<keyof Content, MapKey>] extends [never, never] ? true : never;
const mapMatchesContent: SameKeys = true;
void mapMatchesContent;

export interface Piece<K extends keyof Content> {
  value: Content[K];
  updatedAt: string; // ISO 8601
}

/** Read one piece for a known language. All pieces are sample data until Phase 2. */
export async function readPiece<K extends keyof Content>(key: K, locale: Locale): Promise<Piece<K>> {
  return readSample(key, locale);
}

/** Read one piece in the current page's language. */
export async function getPiece<K extends keyof Content>(key: K): Promise<Piece<K>> {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  return readPiece(key, locale);
}

/** Like getPiece, when the page does not show the piece's age. */
export async function getContent<K extends keyof Content>(key: K): Promise<Content[K]> {
  return (await getPiece(key)).value;
}
