import Link from "next/link";
import { getI18n } from "@/i18n/dictionaries";

export default async function NotFound() {
  const { locale, dict } = await getI18n();
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <span aria-hidden className="text-5xl">🐜</span>
      <h1 className="text-xl font-bold">{dict.notFound.title}</h1>
      <Link href={`/${locale}`} className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-background">
        {dict.notFound.back}
      </Link>
    </div>
  );
}
