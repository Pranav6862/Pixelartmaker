import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Reduce JPEG, PNG, WebP, AVIF, GIF, and BMP image sizes online with browser-supported compression, resizing, and previews. Files stay on your device.";

export const metadata: Metadata = {
  title: "Image Compressor – Reduce Image Size Online",
  description,
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/image-compressor" } : undefined,
};

export default function ImageCompressorPage() {
  return (
    <>
      <Navbar />
      <main>
        <ImageToolSwitcher initialMode="compress" />
        <section className="border-t border-border bg-charcoal-900/40 px-4 py-12 sm:px-6">
          <div className="prose-pixel mx-auto max-w-3xl">
            <h2>Reduce image size without guessing</h2>
            <p>Choose a quality level for a quick export, or set a maximum file size when a form, email, or website has a limit. For JPEG, WebP, and browser-supported AVIF, the reducer searches for an encoding quality that fits your target. If quality reduction is not enough, target mode can gradually reduce dimensions while keeping their proportions. The result shows the file size and pixel dimensions measured from the output.</p>
            <p>Image compression has trade-offs. JPEG, WebP, and AVIF quality settings are lossy, so some visual information may change. PNG uses lossless pixel encoding but may not become smaller. A very low target may not be achievable without an impractically small image; when that happens, the tool reports the actual result rather than claiming the limit was reached.</p>
            <p>Need exact pixel dimensions rather than a file-size limit? Use the <Link href="/image-resizer">Image Resizer</Link> to set width, height, or percentage scaling.</p>
            <h2>Format and transparency notes</h2>
            <p>Available output formats depend on the browser’s actual image encoders. PNG, WebP, and AVIF can retain transparency when the browser supports them. JPEG cannot store transparent pixels, so transparent areas are rendered white. Canvas exports do not copy embedded EXIF metadata. Animated GIFs are detected and rejected rather than silently reduced to a still frame; static GIFs and other inputs must also decode successfully in the browser to be processed.</p>

            <h2>Image compression guide</h2>
            <ol>
              <li>Add one or more supported images. They are read and processed in your browser.</li>
              <li>Choose an output format. WebP is a useful starting point for smaller web images; choose JPEG for broad compatibility or PNG when you need lossless pixels and transparency.</li>
              <li>Adjust compression quality and review the local size estimate. Select <strong>Compress</strong> to create the files, compare the measured result, and download the images you want.</li>
            </ol>
            <p>Need a specific upload limit? Open the optional maximum-file-size setting and enter a target in KB. The tool reports when a limit could not be reached rather than claiming a smaller size than it produced. For exact pixel dimensions, use the <Link href="/image-resizer">image resizer</Link>; both tools are available from the image tools workspace.</p>

            <h2>Choosing an image format</h2>
            <ul>
              <li><strong>WebP:</strong> a good default for web use, with lossy compression and transparency where supported.</li>
              <li><strong>JPEG:</strong> a broadly compatible choice for photographs. It does not preserve transparency.</li>
              <li><strong>PNG:</strong> lossless pixel encoding that can preserve transparency; file size may not decrease.</li>
              <li><strong>AVIF:</strong> can produce compact images, but availability depends on the browser’s encoder support.</li>
              <li><strong>GIF:</strong> this tool only accepts static GIFs and exports a single still image with a limited palette.</li>
              <li><strong>BMP:</strong> lossless but uncompressed, so it is usually not the best choice when reducing file size.</li>
            </ul>

            <h2>Common questions</h2>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">Will compression reduce image quality?</summary>
              <p>Lossy formats such as JPEG, WebP and AVIF trade some image information for smaller files. Lower quality values generally create smaller outputs, so review the result before downloading. PNG and BMP do not use this quality control.</p>
            </details>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">How do I meet a form or website size limit?</summary>
              <p>Set a target in KB in the compressor. For JPEG, WebP, AVIF and GIF, it lowers quality first and may resize while preserving proportions. The result reports the actual size if the limit cannot be reached.</p>
            </details>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">Why is the estimated size different from the original?</summary>
              <p>The estimate uses the selected browser encoder and current settings to encode your image locally. The completed result displays the actual output size. Some formats or images can become larger instead of smaller.</p>
            </details>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">Can I compress an animated GIF?</summary>
              <p>No. Animated GIF input is rejected to avoid silently removing its animation. Use a static image instead if you want to process a still frame.</p>
            </details>
            <p>Other image tasks—including format conversion, cropping and favicon generation—are in the <Link href="/image-compressor">image tools workspace</Link>. For PDF optimization, go straight to the <Link href="/pdf-compressor">PDF compressor</Link>; the other PDF tasks are available under its PDF tab.</p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
