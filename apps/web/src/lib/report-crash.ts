// Browser only: tells our own server that a page broke. Called by instrumentation-client.ts for
// errors nobody caught, and by the error page. Never throws, or it would cause errors itself.
import { cleanMessage, isNoise, pageOf, placeOf } from "./crash";

const MAX_PER_PAGE_LOAD = 5;
const sent = new Set<string>();

/** The reader's browser asks sites not to track. We then count nothing at all. */
export const asksNotToTrack = () =>
  navigator.doNotTrack === "1" || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;

/** `shown`: the reader saw our error page, so it counts even when the trail is not in our code. */
export function reportCrash(error: unknown, shown = false) {
  try {
    if (!(error instanceof Error) || asksNotToTrack()) return;
    const stack = error.stack ?? "";
    const place = placeOf(stack);
    if (!shown && (!place || isNoise(`${error.name}: ${error.message}`, stack))) return;
    const digest = (error as { digest?: unknown }).digest;
    // Errors on our server arrive without words, only with a number to look up in Vercel's logs.
    const message = digest ? `Server error ${String(digest).slice(0, 40)}` : cleanMessage(error.name, error.message);
    if (sent.has(message) || sent.size >= MAX_PER_PAGE_LOAD) return;
    sent.add(message);
    void fetch("/api/crash", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, place, page: pageOf(location.pathname) }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Nothing more we can do.
  }
}
