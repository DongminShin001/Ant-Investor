/** Open the phone's share sheet, or copy the text. Returns what happened. */
export async function shareLink(text: string, url: string): Promise<"shared" | "copied" | "none"> {
  if (navigator.share) {
    try {
      await navigator.share({ text, url });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "none"; // closed on purpose
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return "copied";
  } catch {
    return "none";
  }
}
