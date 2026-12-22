// Sample version of every piece of content, one set per language.
import type { Locale } from "@/i18n/config";
import type { Content, Piece } from "../types";
import { sampleMarket } from "./market";
import { SAMPLE_UPDATED_AT, sampleMarketHistory, sampleStocks, sampleStockWhy } from "./stocks";
import { textEn, type SampleText } from "./text.en";
import { textKo } from "./text.ko";

const marketHistory = sampleMarketHistory(sampleMarket.indices[0].value);

function build({ reasons, ...words }: SampleText): Content {
  return { ...sampleStocks, ...sampleMarket, marketHistory, ...words, stockWhy: sampleStockWhy({ reasons, ...words }) };
}

const SAMPLE: Record<Locale, Content> = { en: build(textEn), ko: build(textKo) };

export function readSample<K extends keyof Content>(key: K, locale: Locale): Piece<K> {
  return { value: SAMPLE[locale][key], updatedAt: SAMPLE_UPDATED_AT };
}
