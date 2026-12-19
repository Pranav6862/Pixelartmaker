import type { ReactNode } from "react";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import BreadcrumbSchema from "@/components/shared/BreadcrumbSchema";

type GuideSection = { heading: string; body: ReactNode; bullets?: ReactNode[] };
type GuideFaq = { question: string; answer: string };
type RelatedLink = { href: string; label: string };

export default function SeoGuidePage({
  path,
  title,
  eyebrow,
  description,
  lead,
  sections,
  faqs,
  related,
}: {
  path: string;
  title: string;
  eyebrow: string;
  description: string;
  lead: string;
  sections: GuideSection[];
  faqs: GuideFaq[];
  related: RelatedLink[];
}) {
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description,
    author: { "@type": "Organization", name: "Pixel Art Maker" },
    publisher: { "@type": "Organization", name: "Pixel Art Maker" },
  };

  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
          <p>
            <Link href="/pixel-art-editor" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900 transition hover:brightness-110">
              Try it in the editor
            </Link>
          </p>
          {sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              <div>{section.body}</div>
              {section.bullets && <ul>{section.bullets.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul>}
            </section>
          ))}
          <h2>Frequently asked questions</h2>
          <div className="space-y-2 not-prose">
            {faqs.map((faq) => (
              <details key={faq.question} className="group rounded-xl border border-white/5 bg-charcoal-800 px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-accent-ivory marker:hidden">
                  {faq.question}<span className="text-accent-cyan transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
          <h2>Related tools and guides</h2>
          <ul>{related.map((item) => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}</ul>
        </article>
      </main>
      <BreadcrumbSchema items={[{ name: "Guides", url: "/guides" }, { name: title, url: path }]} />
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
    </>
  );
}
