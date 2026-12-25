import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import ToolSchema from "@/components/shared/ToolSchema";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Add a text watermark to an image online — position, size, opacity and color controls with a live preview. Free and processed in your browser.";

export const metadata: Metadata = {
  title: "Watermark Image - Add Text Watermarks Online",
  description: asciiMeta(description),
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/image-watermark" } : undefined,
};

export default function ImageWatermarkPage() {
  return <>
    <Navbar />
    <main className="pf-tool-page">
      <ImageToolSwitcher initialMode="watermark" />
      <section className="border-t border-border bg-charcoal-900/40 px-4 py-12 sm:px-6">
        <article className="prose-pixel mx-auto max-w-3xl">
          <h2>Add or remove watermarks in one place</h2>
          <p>The Watermark tool does both jobs: add a copyright line, a name, or a label to any photo — or switch to Remove watermark to brush away an unwanted stamp and rebuild the area from its surroundings. Set the text, pick one of nine anchor positions, and tune the size, opacity, rotation and color with live preview. The original file stays untouched — the result is exported as a new PNG or JPEG.</p>
          <h2>Keep it readable, keep it honest</h2>
          <p>A watermark protects shared images best when it is visible but not distracting: 60–80% opacity and a size around 5–15% of the image width work well. PNG output preserves transparency in the source; JPEG output flattens the image on a white background and suits photos.</p>
          <h2>Continue editing</h2>
          <p>Before watermarking, use the <Link href="/image-cropper">image cropper</Link> to frame the photo or the <Link href="/image-resizer">image resizer</Link> for exact dimensions. To reduce the finished file for email or an upload form, open the <Link href="/image-compressor">image compressor</Link>. And if you ever need one gone again — yours or a stray date stamp — switch to <Link href="/watermark-remover">Remove watermark</Link> in the same tool.</p>
        </article>
      </section>
    </main>
    <Footer />
      <ToolSchema name="Watermark Studio" path="/image-watermark" description={asciiMeta(description)} />
  </>;
}
