import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import ToolSchema from "@/components/shared/ToolSchema";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Convert JPEG, PNG, WebP, AVIF and HEIC images online in your browser. Compare format compatibility, transparency and quality before downloading.";

export const metadata: Metadata = {
  title: "Image Converter - Convert JPG, PNG, WebP & AVIF",
  description: asciiMeta(description),
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/image-converter" } : undefined,
};

export default function ImageConverterPage() {
  return <>
    <Navbar />
    <main className="pf-tool-page">
      <ImageToolSwitcher initialMode="convert" />
      <section className="border-t border-border bg-charcoal-900/40 px-4 py-12 sm:px-6">
        <article className="prose-pixel mx-auto max-w-3xl">
          <h2>Convert image formats in your browser</h2>
          <p>Add an image, select an output format, review the preview, and download the converted copy. Supported output formats depend on the encoders available in your browser. The source file is not overwritten.</p>
          <h2>Choose a format for the image</h2>
          <ul>
            <li><strong>JPEG:</strong> widely compatible for photographs, but it does not preserve transparency and uses lossy quality settings.</li>
            <li><strong>PNG:</strong> lossless pixel encoding that preserves transparency; file size can be larger than the source.</li>
            <li><strong>WebP:</strong> supports transparency and lossy quality adjustment in browsers that can encode it.</li>
            <li><strong>AVIF:</strong> can create compact images, but encoder and destination support vary.</li>
            <li><strong>SVG:</strong> this tool traces raster colors and edges into vector shapes; it does not wrap the original photo as a bitmap. Photographs may look simplified.</li>
          </ul>
          <p>Converting a HEIC or HEIF source may require browser-side decoding support. If a format cannot be decoded or encoded, the tool reports that instead of renaming the original data. Animated GIFs are not supported by the current conversion workflow.</p>
          <p>Need to change pixel dimensions as well? Use the <Link href="/image-resizer">image resizer</Link>. To reduce bytes to an upload limit, use the <Link href="/image-compressor">image compressor</Link>.</p>
        </article>
      </section>
    </main>
    <Footer />
      <ToolSchema name="Image Converter" path="/image-converter" description={asciiMeta(description)} />
  </>;
}
