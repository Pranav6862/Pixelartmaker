import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import BreadcrumbSchema from "@/components/shared/BreadcrumbSchema";
import AdSlot from "@/components/ads/AdSlot";
import RelatedGuides from "@/components/guides/RelatedGuides";

export const metadata: Metadata = {
  title: "Pixel Art Export Sizes and Formats",
  description: "Understand the PNG, transparent PNG, SVG, code and palette-sheet exports in Pixel Art Maker, including dimensions and limitations.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/guides/pixel-art-export-sizes" } : undefined,
};

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Pixel art export sizes and formats",
  description: "Understand the PNG, transparent PNG, SVG, code and palette-sheet exports in Pixel Art Maker, including dimensions and limitations.",
  author: { "@type": "Organization", name: "Pixel Art Maker" },
  publisher: { "@type": "Organization", name: "Pixel Art Maker" },
};

export default function ExportSizesGuide() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Pixel Art Maker guide · 5 minute read</p>
          <h1>Pixel art export sizes and formats</h1>
          <p className="lead">The best export depends on where the artwork will be used. Pixel Art Maker creates a raster PNG for general use, an SVG representation for scalable layouts, a four-variant palette sheet and code examples for development.</p>

          <h2>Image dimensions in the editor</h2>
          <p>The editor keeps the source aspect ratio and processes an output whose longest side is at most 2,048 pixels. Smaller images retain their original dimensions. If an uploaded image is larger, Pixel Art Maker scales it down before applying the pixel grid. The visible preview and PNG download use those processed dimensions.</p>
          <p>Pixel size is measured in pixels on the processed image. For example, a 1,200-pixel-wide image with a 10-pixel setting is sampled into roughly 120 columns before it is enlarged with nearest-neighbour rendering. The final output is enlarged back to the processed image dimensions.</p>

          <h2>PNG and transparent PNG</h2>
          <p>PNG is a lossless raster format supported by browsers, image editors and most game-development workflows. The transparent PNG option writes the same processed image while retaining alpha values from the source. If the original is an opaque photograph, that file will still have an opaque background—transparency is preserved, not invented.</p>
          <p>Use PNG for a stable, broadly compatible copy. If a project requires a specific sprite size or color profile, verify the downloaded file in the target application before importing it.</p>

          <h2>What is inside the palette sheet?</h2>
          <p>Pixel Art Maker&apos;s palette sheet is a static 2 × 2 PNG. Each cell shows the same source processed with a different palette: Original, Game Boy, SNES-inspired and Warm. The cell images are scaled to fit a maximum sheet edge of 2,048 pixels. This makes the sheet useful for comparing treatments, but it is not a sequence of animation frames and does not include timing metadata.</p>

          <AdSlot placement="guide.mid" />

          <h2>3D exports</h2>
          <p>The editor&apos;s 3D view can also export the converted artwork as a 3D model: GLB, OBJ and STL files, plus a PNG render. Those formats are covered on the <Link href="/3d-pixel-art">3D pixel art maker</Link> page.</p>

          <h2>SVG and code exports</h2>
          <p>For grids up to 40,000 reduced pixels, the SVG export groups same-coloured pixel runs into vector paths. This can scale cleanly and remain compact. More detailed grids are exported as an SVG file containing an embedded PNG so that a very large number of vector shapes does not make the file unwieldy.</p>
          <p>Code examples include CSS, HTML Canvas, JavaScript, SVG, Python with Pillow and p5.js. Browser-based snippets embed the generated image data so they can reproduce the current output. The Python example reads a local <code>input.png</code> file and recreates a similar pixelation and palette-reduction process; results can differ slightly because image libraries use different resampling and quantization implementations.</p>

          <h2>Choosing a format</h2>
          <div className="not-prose my-5 overflow-hidden rounded-xl border border-white/10">
            <div className="grid grid-cols-[minmax(95px,0.4fr)_1fr] border-b border-white/10 bg-charcoal-800 px-4 py-3 text-xs font-semibold text-accent-ivory"><span>Format</span><span>Useful for</span></div>
            {[
              ["PNG", "A general-purpose, lossless image for a website, document or editor."],
              ["Transparent PNG", "The same raster output while keeping alpha already present in the source."],
              ["Palette sheet", "A quick visual comparison of four color treatments in one static image."],
              ["SVG", "Scalable artwork; compact grids are vector paths, detailed grids use an embedded PNG."],
              ["Code", "A starting point for rendering the artwork in a web or Python project."],
            ].map(([format, use]) => <div key={format} className="grid grid-cols-[minmax(95px,0.4fr)_1fr] gap-3 border-b border-white/5 px-4 py-3 text-xs leading-5 last:border-b-0"><strong className="text-accent-cyan">{format}</strong><span className="text-muted-foreground">{use}</span></div>)}
          </div>

          <h2>Before you publish</h2>
          <p>Check that the artwork remains legible at its final display size, inspect transparent edges against a contrasting background and confirm that the source image is yours to use. If the export is for a game atlas, create and validate your final atlas layout in the game engine or image editor that will consume it.</p>
          <p>See the <Link href="/guides/photo-to-pixel-art">photo-to-pixel-art guide</Link> for help tuning the image before you export, read the <Link href="/guides/image-to-css-pixel-art-generator">CSS pixel-art export guide</Link>, or open the <Link href="/pixel-art-editor">editor</Link> to make a new version.</p>
        </article>
        <RelatedGuides current="pixel-art-export-sizes" />
      </main>
      <BreadcrumbSchema items={[{ name: "Guides", url: "/guides" }, { name: "Export sizes and formats", url: "/guides/pixel-art-export-sizes" }]} />
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
    </>
  );
}
