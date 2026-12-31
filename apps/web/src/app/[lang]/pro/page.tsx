import type { Metadata } from "next";
import Link from "next/link";
import { Card, Page } from "@/components/ui";
import { PricesLater } from "@/components/news/PricesLater";
import { SHOW_PRICES } from "@/content/mode";
import { getI18n } from "@/i18n/dictionaries";
import { pageMeta } from "@/lib/page-meta";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return pageMeta({ path: "/pro", title: dict.nav.pro, description: dict.pricing.title, index: SHOW_PRICES });
}

/** Ant Pro plan page. Pro is not on sale yet (Phase 4): the button says "coming soon". */
export default async function ProPage() {
  if (!SHOW_PRICES) return <PricesLater />;
  const { locale, dict } = await getI18n();
  const p = dict.pricing;
  const t = p.tiers;
  return (
    <Page>
      <div className="mx-auto max-w-3xl space-y-3 text-center">
        <span className="text-sm font-bold text-accent">{p.eyebrow}</span>
        <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-[44px]">{p.title}</h1>
        <p className="text-lg text-muted">{p.intro}</p>
      </div>

      <div className="grid items-stretch gap-4 md:grid-cols-3">
        {(["browse", "free"] as const).map((k) => (
          <section key={k} className="flex flex-col gap-5 rounded-3xl border border-border bg-panel p-7">
            <div className="space-y-1">
              <h2 className="text-xl font-bold">{t[k].name}</h2>
              <p className="text-sm text-faint">{t[k].who}</p>
            </div>
            <p className="num text-4xl font-bold">{t[k].price}</p>
            <ul className="flex-1 space-y-2.5 text-[15px] text-muted">
              {t[k].items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
            <Link
              href={k === "browse" ? `/${locale}` : `/${locale}/start`}
              className={`flex min-h-12 items-center justify-center rounded-2xl text-[15px] font-bold ${
                k === "browse" ? "border border-border" : "bg-ink text-on-ink"
              }`}
            >
              {t[k].cta}
            </Link>
          </section>
        ))}
        <section className="flex flex-col gap-5 rounded-3xl bg-ink p-7 text-on-ink">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-white">{t.pro.name}</h2>
              <p className="text-sm text-ink-muted">{t.pro.who}</p>
            </div>
            <span className="rounded-md bg-accent-bg px-2 py-1 text-xs font-bold text-on-accent">{p.early}</span>
          </div>
          <p className="flex items-baseline gap-1.5">
            <span className="num text-4xl font-bold text-white">{t.pro.price}</span>
            <span className="text-sm text-ink-muted">{t.pro.per}</span>
          </p>
          <ul className="flex-1 space-y-2.5 text-[15px]">
            {t.pro.items.map((it) => (
              <li key={it}>{it}</li>
            ))}
          </ul>
          <button
            type="button"
            disabled
            className="min-h-12 cursor-not-allowed rounded-2xl bg-accent-bg text-[15px] font-bold text-on-accent opacity-90"
          >
            {t.pro.cta}
          </button>
        </section>
      </div>

      <Card className="space-y-4 p-6 sm:p-8">
        <h2 className="text-xl font-black">{p.compareTitle}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-separate border-spacing-0 text-[15px]">
            <thead>
              <tr className="text-sm">
                <th scope="col" className="w-2/5 border-b border-border py-3 text-left font-bold">{p.cols.feature}</th>
                <th scope="col" className="border-b border-border py-3 font-bold">{p.cols.browse}</th>
                <th scope="col" className="border-b border-border py-3 font-bold">{p.cols.free}</th>
                <th scope="col" className="border-b border-border bg-cream py-3 font-bold">{p.cols.pro}</th>
              </tr>
            </thead>
            <tbody>
              {p.rows.map((r) => (
                <tr key={r.label}>
                  <th scope="row" className="border-b border-border py-3.5 text-left font-medium">{r.label}</th>
                  <td className="border-b border-border py-3.5 text-center text-muted">{r.browse}</td>
                  <td className="border-b border-border py-3.5 text-center text-muted">{r.free}</td>
                  <td className="border-b border-border bg-cream py-3.5 text-center font-bold">{r.pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {p.faq.map((f) => (
          <section key={f.q} className="space-y-2 rounded-3xl border border-border bg-panel p-6">
            <h3 className="text-[17px] font-bold">{f.q}</h3>
            <p className="text-[15px] leading-relaxed text-muted">{f.a}</p>
          </section>
        ))}
      </div>
    </Page>
  );
}
