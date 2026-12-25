import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import ToolSchema from "@/components/shared/ToolSchema";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Generate a favicon ICO and a ZIP of multi-size PNG app icons from a logo or image. Preview and process the files locally in your browser.";

export const metadata: Metadata = {
  title: "Favicon Generator - Create ICO and PNG Icons",
  description: asciiMeta(description),
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/favicon-maker" } : undefined,
};

export default function FaviconMakerPage() {
  return <>
    <Navbar />
    <main className="pf-tool-page">
      <ImageToolSwitcher initialMode="favicon" />
      <section className="border-t border-border bg-charcoal-900/40 px-4 py-12 sm:px-6">
        <article className="prose-pixel mx-auto max-w-3xl">
          <h2>Make a favicon and app-icon pack</h2>
          <p>Choose a logo or image to generate a ZIP containing PNG icons at several browser and app sizes, a multi-size ICO, and a web manifest. The preview and files are generated in your browser; the source image is not uploaded.</p>
          <h2>How the icon sizes are prepared</h2>
          <p>The generator includes 16, 32, 48, 180, 192, 256, and 512 pixel PNGs. It fits the source inside square canvases and adds transparent padding rather than cropping a non-square logo. A square source usually makes the clearest small icons. Review the preview and test the downloaded files in your own site before publishing.</p>
          <p>For another kind of image output, use the <Link href="/image-converter">image converter</Link>, <Link href="/image-resizer">image resizer</Link>, or <Link href="/image-cropper">image cropper</Link>.</p>
        </article>
      </section>
    </main>
    <Footer />
      <ToolSchema name="Favicon Maker" path="/favicon-maker" description={asciiMeta(description)} />
  </>;
}
