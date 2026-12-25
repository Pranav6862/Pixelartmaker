import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import ToolSchema from "@/components/shared/ToolSchema";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Generate QR codes from any link or text, free. Choose size, error correction and colors, then download PNG or SVG. Created in your browser — nothing is uploaded.";

export const metadata: Metadata = {
  title: "QR Code Generator - Free, Customizable & Private",
  description: asciiMeta(description),
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/qr-code-generator" } : undefined,
};

export default function QrCodeGeneratorPage() {
  return <>
    <Navbar />
    <main className="pf-tool-page">
      <ImageToolSwitcher initialCategory="qr" />
      <section className="border-t border-border bg-charcoal-900/40 px-4 py-12 sm:px-6">
        <article className="prose-pixel mx-auto max-w-3xl">
          <h2>Make a QR code for a link, text or contact</h2>
          <p>Paste any URL or text and the preview updates as you type. Download a PNG for slides, posters and social posts, or an SVG that stays sharp at any print size. No sign-up, no expiry — a QR code generated here is a plain static code that works forever.</p>
          <h2>Colors, size and error correction</h2>
          <p>Dark modules on a light background scan most reliably; keep the contrast strong and test with your phone before printing. Error correction adds resilience — “High” keeps a code scannable even if part of it is damaged or covered, which is useful for packaging and signage.</p>
          <h2>Works with the rest of the toolkit</h2>
          <p>Need a matching icon first? Open the <Link href="/favicon-maker">favicon maker</Link>. Shrinking photos for print or forms? Use the <Link href="/image-compressor">image compressor</Link>, and see the <Link href="/guides">guides</Link> for practical walkthroughs.</p>
        </article>
      </section>
    </main>
    <Footer />
      <ToolSchema name="QR Code Generator" path="/qr-code-generator" description={asciiMeta(description)} />
  </>;
}
