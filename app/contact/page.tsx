import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";

export const metadata: Metadata = {
  title: "Contact Pixel Art Maker",
  description: "Contact the Pixel Art Maker website operator with a question, issue or suggestion.",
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
          <p className="mt-5 max-w-2xl leading-7 text-muted-foreground">Send feedback, report a bug, or ask a privacy question through our form. Please don’t include private images or sensitive personal information.</p>
          <a href="https://tally.so/r/6D7ADP" target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex min-h-12 items-center rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900">Open the feedback and privacy form</a>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">The form is hosted by Tally. Information you submit, including your message and any optional reply email, will be processed by Tally and made available to the site operator.</p>
          {email && <p className="mt-5 text-sm text-muted-foreground">You can also <a href={`mailto:${email}`} className="text-accent-cyan underline-offset-2 hover:underline">email the Pixel Art Maker team</a>.</p>}
        </section>
      </main>
      <Footer />
    </>
  );
}
