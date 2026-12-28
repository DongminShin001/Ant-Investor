import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";

/** Title, text and picture shown when a link is posted in a chat. Pictures: `shorts/cards.mjs`. */
export function shareCard(picture: "why" | "match", locale: Locale, title: string, description: string): Metadata {
  const images = [{ url: `/share/${picture}-${locale}.png`, width: 1200, height: 630 }];
  return {
    title,
    description,
    openGraph: { title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
