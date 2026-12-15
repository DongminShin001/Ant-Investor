import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { getI18n } from "@/i18n/dictionaries";

export default async function NotFound() {
  const { locale, dict } = await getI18n();
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <LogoMark className="h-14 w-14" />
      <h1 className="text-xl font-bold">{dict.notFound.title}</h1>
      <Link href={`/${locale}`} className="rounded-xl bg-accent-bg px-5 py-2.5 text-sm font-bold text-on-accent">
        {dict.notFound.back}
      </Link>
    </div>
  );
}
