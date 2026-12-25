import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import ToolSchema from "@/components/shared/ToolSchema";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Reduce JPEG, PNG, WebP, AVIF, GIF, and BMP image sizes online with browser-supported compression, resizing, and previews. Files stay on your device.";

export const metadata: Metadata = {
  title: "Image Compressor - Reduce Image Size Online",
  description: asciiMeta(description),
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/image-compressor" } : undefined,
  openGraph: {
    type: "website",
    url: "/image-compressor",
    siteName: "Pixel Art Maker",
    title: "Image Compressor - Reduce Image Size Online",
    description: asciiMeta(description),
    images: [{ url: "/open-graph.png", width: 1440, height: 920, alt: "Pixel Art Maker image tools" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Image Compressor - Reduce Image Size Online",
    description: asciiMeta(description),
    images: ["/open-graph.png"],
  },
};

export default function ImageCompressorPage() {
  return (
    <>
      <Navbar />
      <main className="pf-tool-page">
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

            <h2>Compress images to a file-size limit</h2>
            <p>Use this free image compressor’s target mode to enter a maximum size in KB. The encoder measures candidate files while adjusting quality; when quality alone cannot fit, it reduces the image dimensions proportionally. It keeps the best measured result and shows whether that result actually meets the limit. A target is a ceiling, not a promise of an exact byte count.</p>
            <p>For example, you can try targets such as 50 KB, 100 KB, or 200 KB for an online form, email attachment, or upload limit. These are starting points, not guaranteed results: the source image, its dimensions, chosen format, and visual detail affect the minimum achievable size. Very small targets may require a result too small to use; the tool reports a miss rather than saying the target was met.</p>

            <h2>What compression changes</h2>
            <p>JPEG, WebP, and AVIF use lossy quality settings here: they discard some image information to reduce bytes, and fine texture or edges may soften as quality falls. PNG uses lossless pixel encoding, so it preserves pixel values and transparency but can remain large. WebP is a practical web option; JPEG is useful when a destination specifically requires a widely compatible photo format. Compare the before-and-after previews at the size you plan to use.</p>
            <p>Encoder availability depends on your browser. This compressor accepts static GIFs only; animated GIFs are rejected so their motion is not silently lost. If you need a different format, use the <Link href="/image-compressor#convert-tab">image format converter</Link>. For precise pixel dimensions, see the <Link href="/image-resizer">image resizer</Link>; to trim edges or correct orientation, open <Link href="/image-compressor#crop-tab">Crop &amp; flip</Link>. The <Link href="/guides/draw-animate-or-convert">image conversion guide</Link> explains common format choices.</p>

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
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">How can I compress an image to 50 KB, 100 KB, or 200 KB?</summary>
              <p>Enter the desired maximum in KB in target mode. Whether the file fits depends on its content, dimensions, and format. Check the measured result after compression; a very small target may not be achievable at a usable size.</p>
            </details>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">Does compression change image dimensions?</summary>
              <p>Quality mode keeps the current dimensions unless you choose resize controls. Target mode can reduce dimensions proportionally when quality adjustment is not enough to meet the selected maximum.</p>
            </details>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">Are my images uploaded to a server?</summary>
              <p>No. Image data is processed locally in your browser; the compressor does not upload the selected files to an image-processing server.</p>
            </details>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">Why can the output be larger than the original?</summary>
              <p>Some formats are already efficient for that image, and converting formats can add encoding overhead. Try another supported format or quality setting and compare the measured sizes before downloading.</p>
            </details>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">Can I compress multiple images at once?</summary>
              <p>Yes. Add a batch of supported images, choose shared output settings, then compress and review each file’s measured size and dimensions individually.</p>
            </details>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">How do I compress an image online?</summary>
              <p>Add an image, choose an output format, then select a quality setting or target maximum. Compress it, compare the measured output with the original, and download it if it meets your needs.</p>
            </details>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">Can I compress a PNG image online?</summary>
              <p>Yes. Choose PNG as the output. It preserves transparency and pixel values, but its file size may not decrease; WebP can be an alternative when the receiving site supports it.</p>
            </details>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">Which format should I choose for a smaller image?</summary>
              <p>WebP or AVIF can be useful for smaller web images, while JPEG is broadly compatible for photos. The best result depends on the image and on formats supported by your browser and destination.</p>
            </details>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">How do I compress a JPG or JPEG photo?</summary>
              <p>Choose JPEG as the output format, then use quality mode or set a maximum in KB. JPEG is broadly compatible for photos, but it does not retain transparency.</p>
            </details>
            <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
              <summary className="cursor-pointer font-semibold text-accent-ivory">Can I compress WebP or AVIF images?</summary>
              <p>Yes, when your browser can decode the source and provide the selected output encoder. Both formats use lossy quality settings here; available output formats can vary by browser.</p>
            </details>
            <p>Other image tasks—including format conversion, cropping and favicon generation—are in the <Link href="/image-compressor">image tools workspace</Link>. For PDF optimization, go straight to the <Link href="/pdf-compressor">PDF compressor</Link>; the other PDF tasks are available under its PDF tab.</p>
          </div>
        </section>
      </main>
      <Footer />
      <ToolSchema name="Image Compressor" path="/image-compressor" description={asciiMeta(description)} />
    </>
  );
}
