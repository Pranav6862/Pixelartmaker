import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Add a text watermark to an image online — position, size, opacity and color controls with a live preview. Free and processed in your browser.";

export const metadata: Metadata = {
  title: "Watermark Image – Add Text Watermarks Online",
  description,
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/image-watermark" } : undefined,
};

export default function ImageWatermarkPage() {
  return <>
    <Navbar />
    <main className="pf-tool-page">
      <ImageToolSwitcher initialMode="watermark" />
      <section className="border-t border-border bg-charcoal-900/40 px-4 py-12 sm:px-6">
        <article className="prose-pixel mx-auto max-w-3xl">
          <h2>Stamp text over a photo</h2>
          <p>Add a copyright line, a name, or a label to any photo. Set the text, pick one of nine anchor positions, and tune the size, opacity, rotation and color with live preview. The original file stays untouched — the watermark is exported as a new PNG or JPEG.</p>
          <h2>Keep it readable, keep it honest</h2>
          <p>A watermark protects shared images best when it is visible but not distracting: 60–80% opacity and a size around 5–15% of the image width work well. PNG output preserves transparency in the source; JPEG output flattens the image on a white background and suits photos.</p>
          <h2>Continue editing</h2>
          <p>Before watermarking, use the <Link href="/image-cropper">image cropper</Link> to frame the photo or the <Link href="/image-resizer">image resizer</Link> for exact dimensions. To reduce the finished file for email or an upload form, open the <Link href="/image-compressor">image compressor</Link>. And if you ever need one gone again — yours or a stray date stamp — the <Link href="/watermark-remover">watermark remover</Link> rebuilds the area from its surroundings.</p>
        </article>
      </section>
    </main>
    <Footer />
  </>;
}
