import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import BreadcrumbSchema from "@/components/shared/BreadcrumbSchema";

export type LandingFaq = { question: string; answer: string };
export type LandingLink = { href: string; label: string; text: string };
export type LandingTable = {
  title: string;
  caption?: string;
  head: string[];
  rows: string[][];
  note?: string;
};

/**
 * Shared SEO landing template: exact-match H1 above the live tool, proven
 * "How it works" steps, an explainer, FAQ with FAQPage JSON-LD, and related
 * tools. Used by the compress-to-size and format-conversion pages.
 */
export default function ToolLanding({
  breadcrumb,
  eyebrow,
  title,
  lead,
  trust,
  children,
  steps,
  introTitle,
  intro,
  table,
  faqs,
  related,
}: {
  breadcrumb: { name: string; url: string }[];
  eyebrow: string;
  title: string;
  lead: string;
  trust?: string[];
  children: ReactNode;
  steps: { title: string; text: string }[];
  introTitle: string;
  intro: string[];
  table?: LandingTable;
  faqs: LandingFaq[];
  related: LandingLink[];
}) {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const pagePath = breadcrumb[breadcrumb.length - 1]?.url ?? "/";
  const appSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: title,
    description: lead,
    url: siteUrl ? `${siteUrl}${pagePath}` : pagePath,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
  return (
    <>
      <BreadcrumbSchema items={breadcrumb} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }} />
      <section className="mx-auto max-w-7xl px-4 pt-28 sm:px-6 sm:pt-32">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-emerald">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-accent-ivory sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">{lead}</p>
        {trust && trust.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {trust.map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-charcoal-800/70 px-3 py-1.5 text-xs font-medium text-muted-foreground">
                <CheckCircle2 size={13} className="shrink-0 text-accent-emerald" aria-hidden="true" />{item}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6">{children}</div>

      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight text-accent-ivory">How it works</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="glass-surface rounded-2xl p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-cyan/10 text-sm font-bold tabular-nums text-accent-cyan">{index + 1}</span>
              <h3 className="mt-4 text-sm font-semibold text-accent-ivory">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>

        <div className="prose-pixel mt-14 max-w-3xl">
          <h2>{introTitle}</h2>
          {intro.map((paragraph) => (
            <p key={paragraph.slice(0, 24)}>{paragraph}</p>
          ))}
        </div>

        {table && (
          <div className="mt-12 max-w-3xl">
            <h2 className="text-2xl font-semibold tracking-tight text-accent-ivory">{table.title}</h2>
            {table.caption ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{table.caption}</p> : null}
            <div className="mt-5 overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 bg-charcoal-800/60">
                    {table.head.map((heading) => (
                      <th key={heading} scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-accent-ivory">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {table.rows.map((row) => (
                    <tr key={row[0]} className="align-top">
                      {row.map((cell, cellIndex) =>
                        cellIndex === 0 ? (
                          <th key={cellIndex} scope="row" className="px-4 py-3 font-medium text-accent-ivory">
                            {cell}
                          </th>
                        ) : (
                          <td key={cellIndex} className="px-4 py-3 text-muted-foreground">
                            {cell}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {table.note ? <p className="mt-3 text-xs leading-5 text-muted-foreground">{table.note}</p> : null}
          </div>
        )}

        <div className="mt-12 max-w-3xl">
          <h2 className="text-2xl font-semibold tracking-tight text-accent-ivory">Frequently asked questions</h2>
          <div className="mt-5 space-y-3">
            {faqs.map((faq) => (
              <details key={faq.question} className="group rounded-xl border border-white/10 bg-charcoal-800/60 px-5 py-4 transition hover:border-white/20">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-accent-ivory">
                  {faq.question}
                  <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/10 text-xs text-muted-foreground transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="mt-12">
          <h2 className="text-2xl font-semibold tracking-tight text-accent-ivory">Related tools</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {related.map((item) => (
              <Link key={item.href} href={item.href} className="glass-surface group rounded-2xl p-5 transition hover:-translate-y-0.5">
                <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-ivory transition group-hover:text-accent-cyan">{item.label}<ArrowUpRight size={14} aria-hidden="true" /></h3>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{item.text}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
