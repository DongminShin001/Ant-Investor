// The error page's words. Apart from the main dictionaries because this page runs in the browser:
// importing those there would add every text on the site, in both languages, to every page.
import type { Locale } from "../config";

export const errorText: Record<Locale, { title: string; body: string; retry: string }> = {
  en: { title: "Something went wrong", body: "We couldn't load this page. Please try again.", retry: "Try again" },
  ko: { title: "문제가 생겼어요", body: "페이지를 불러오지 못했어요. 다시 시도해 주세요.", retry: "다시 시도" },
};
