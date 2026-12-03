import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";

export const metadata: Metadata = {
  title: "Contact Pixel Art Garden",
  description: "Contact the Pixel Art Garden website operator with a question, issue or suggestion.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/contact" } : undefined,
};

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <section className="mx-auto max-w-3xl">
          <p className="eyebrow">Contact</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-accent-ivory sm:text-5xl">We&apos;d like to hear from you.</h1>
          <p className="mt-5 max-w-2xl leading-7 text-muted-foreground">Send feedback about the editor, report a bug or ask a privacy question. Include your browser and a short description of what happened. Please do not email private images unless you have a good reason to share them.</p>
          {email ? (
            <a href={`mailto:${email}`} className="mt-8 inline-flex min-h-12 items-center rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900">Email the Pixel Art Garden team</a>
          ) : (
            <div className="mt-8 rounded-xl border border-accent-orange/25 bg-charcoal-800 p-5 text-sm leading-6 text-muted-foreground">
              <strong className="text-accent-ivory">Contact address not configured yet.</strong> The site owner should set <code className="rounded bg-charcoal-900 px-1.5 py-0.5 font-mono text-xs text-accent-cyan">NEXT_PUBLIC_CONTACT_EMAIL</code> to a monitored address before public launch.
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
