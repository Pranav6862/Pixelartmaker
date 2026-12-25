import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import ToolSchema from "@/components/shared/ToolSchema";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Resize JPEG, PNG, WebP, AVIF, GIF, and BMP images to exact dimensions or by percentage. Keep aspect ratio and process files locally in your browser.";

export const metadata: Metadata = {
  title: "Image Resizer - Resize Photos Online",
  description: asciiMeta(description),
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/image-resizer" } : undefined,
};

export default function ImageResizerPage() {
  return (
    <>
      <Navbar />
      <main className="pf-tool-page">
        <ImageToolSwitcher initialMode="resize" />
        <section className="border-t border-border bg-charcoal-900/40 px-4 py-12 sm:px-6">
          <div className="prose-pixel mx-auto max-w-3xl">
            <h2>Resize without stretching your image</h2>
            <p>Use percentage scaling for a quick proportional change, or set maximum width and height in pixels. With aspect ratio locked, the image fits inside those bounds without stretching and smaller images are not enlarged — or choose Fit + white padding for the exact size with the image centered on white, or Fill and crop to fill the bounds exactly and crop the edges. Turn the lock off only when you intentionally need an exact, potentially distorted size.</p>
            <p>Choose an output format supported by your browser. JPEG quality is adjustable but does not support transparency; transparent areas are filled white. PNG preserves transparency using lossless pixel encoding, while WebP and AVIF are available only when the browser can encode them. Canvas exports do not retain embedded EXIF metadata. Animated GIFs are detected and rejected rather than silently reduced to one frame.</p>
            <p>Need to fit an image under a KB limit? Use the <Link href="/image-compressor">Image Compressor</Link> to target a maximum file size.</p>
          </div>
        </section>
      </main>
      <Footer />
      <ToolSchema name="Image Resizer" path="/image-resizer" description={asciiMeta(description)} />
    </>
  );
}
