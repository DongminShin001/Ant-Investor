import { notFound } from "next/navigation";

// Next.js needs one example address to prepare this page.
export const generateStaticParams = () => [{ missing: ["404"] }];

/** Any address we don't have: our own "not found" page in the reader's language, not the framework's. */
export default async function MissingPage({ params }: PageProps<"/[lang]/[...missing]">) {
  await params;
  notFound();
}
