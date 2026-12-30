/** Facts about the page in the format search engines read (schema.org). Nothing a reader can't see on the page. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // "<" is escaped so that no text can close the script tag.
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
