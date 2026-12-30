// What we keep when a page breaks: the error, the place in our code, the page and the browser.
// Anything a person typed must never get in, so quoted text, links and long numbers are cut out
// in the browser, before sending. Shared by the browser and the API.
export interface Crash {
  message: string;
  place: string;
  page: string;
}

export const CRASH_MESSAGE_MAX = 200;
const PLACE = /\/_next\/static\/[\w./~%-]+?\.js(?:\?[^\s:)]*)?:\d+:\d+/;

/** The error in words, without anything that could be personal. */
export function cleanMessage(name: string, message: string): string {
  let text = message.replace(/\s+/g, " ").replace(/https?:\/\/\S+/g, "(link)").replace(/\S+@\S+/g, "(email)");
  // Browsers quote the text they could not read. Names of code in single quotes are safe and useful.
  if (name === "SyntaxError") text = text.replace(/["'“‘`].*/, "(text)");
  text = text
    .replace(/"[^"]*"|“[^”]*”|`[^`]*`/g, "(text)")
    .replace(/(?<!\w)'(.*?)'(?!\w)/g, (all, inner: string) => (/^[\w$.()[\]]{1,60}$/.test(inner) ? all : "(text)"))
    .replace(/\d{6,}/g, "#");
  return `${name}: ${text}`.slice(0, CRASH_MESSAGE_MAX);
}

/** The first line of our own code in the error's trail, or "" when there is none. */
export const placeOf = (stack: string): string => PLACE.exec(stack)?.[0].replace(/\?[^:]*/, "").slice(-120) ?? "";

/** The page without language, search words or private codes: /en/play/match/abc?ant=5 is /play/match. */
export function pageOf(path: string): string {
  const parts = path.split(/[?#]/)[0].split("/").filter(Boolean);
  if (/^(en|ko)$/.test(parts[0] ?? "")) parts.shift();
  return `/${parts.slice(0, 2).map((p) => (/^[\w.-]{1,40}$/.test(p) ? p : "-")).join("/")}`;
}

/** Errors that are not our page breaking: lost internet, closed pages, browser add-ons. */
export const isNoise = (message: string, stack: string): boolean =>
  /ResizeObserver loop|AbortError|Failed to fetch|Load failed|NetworkError|^Script error/i.test(message) ||
  /-extension:\/\//.test(stack);

/** "Chrome 143, Android": enough to try it ourselves, too little to recognise anyone. */
export function browserOf(ua: string): string {
  const names: [RegExp, string][] = [
    [/KAKAOTALK[/ ](\d+)/i, "KakaoTalk"],
    [/Instagram (\d+)/, "Instagram"],
    [/FBAV\/(\d+)/, "Facebook"],
    [/Edg(?:A|iOS)?\/(\d+)/, "Edge"],
    [/SamsungBrowser\/(\d+)/, "Samsung"],
    [/OPR\/(\d+)/, "Opera"],
    [/(?:Firefox|FxiOS)\/(\d+)/, "Firefox"],
    [/(?:Chrome|CriOS)\/(\d+)/, "Chrome"],
    [/Version\/(\d+).*Safari/, "Safari"],
  ];
  const systems: [RegExp, string][] = [
    [/iPhone|iPad/, "iOS"],
    [/Android/, "Android"],
    [/Windows/, "Windows"],
    [/Mac OS/, "Mac"],
    [/Linux|CrOS/, "Linux"],
  ];
  const name = names.map(([re, n]) => [re.exec(ua)?.[1], n]).find(([version]) => version);
  const system = systems.find(([re]) => re.test(ua))?.[1] ?? "Other";
  return `${name ? `${name[1]} ${name[0]!.slice(0, 4)}` : "Other"}, ${system}`;
}

/** A crash from the outside world, or null when anything about it is off. */
export function parseCrash(raw: unknown): Crash | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { message, place, page } = raw as Record<string, unknown>;
  if (typeof message !== "string" || !message || message.length > CRASH_MESSAGE_MAX) return null;
  if (typeof place !== "string" || placeOf(place) !== place) return null;
  if (typeof page !== "string" || pageOf(page) !== page) return null;
  return { message, place, page };
}
