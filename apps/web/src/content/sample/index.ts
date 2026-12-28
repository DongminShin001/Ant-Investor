// Sample version of every piece of content, one set per language.
import type { Locale } from "@/i18n/config";
import type { Content, Piece } from "../types";
import { sampleMarket } from "./market";
import { SAMPLE_UPDATED_AT, sampleCorrections, sampleMarketHistory, sampleStockNews, sampleStocks, sampleStockWhy } from "./stocks";
import { textEn, type SampleText } from "./text.en";
import { textKo } from "./text.ko";

const marketHistory = sampleMarketHistory(sampleMarket.indices[0].value);

// Made up to show the layout; the page labels these as an example.
const accuracyWeeks: Content["accuracyWeeks"] = [
  { start: "2026-11-30", right: 15, partly: 2, wrong: 1, unclear: 2, reports: 4 },
  { start: "2026-11-23", right: 14, partly: 3, wrong: 2, unclear: 1, reports: 6 },
];

function build({ reasons, news, ...words }: SampleText): Content {
  const text = { reasons, news, ...words };
  return { ...sampleStocks, ...sampleMarket, accuracyWeeks, marketHistory, ...words, stockWhy: sampleStockWhy(text), stockNews: sampleStockNews(text), corrections: sampleCorrections(text) };
}

const SAMPLE: Record<Locale, Content> = { en: build(textEn), ko: build(textKo) };

export function readSample<K extends keyof Content>(key: K, locale: Locale): Piece<K> {
  return { value: SAMPLE[locale][key], updatedAt: SAMPLE_UPDATED_AT };
}
