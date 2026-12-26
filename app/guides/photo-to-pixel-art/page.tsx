import type { Metadata } from "next";
import Link from "next/link";
import { Check, ImagePlus } from "lucide-react";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import BreadcrumbSchema from "@/components/shared/BreadcrumbSchema";
import AdSlot from "@/components/ads/AdSlot";
import RelatedGuides from "@/components/guides/RelatedGuides";

export const metadata: Metadata = {
  title: "How to Turn a Photo into Pixel Art",
  description: "A practical guide to pixel size, limited color palettes and dithering when converting a photo into pixel art online.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/guides/photo-to-pixel-art" } : undefined,
};

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "How to turn a photo into pixel art",
  description: "A practical guide to pixel size, limited color palettes and dithering when converting a photo into pixel art online.",
  author: { "@type": "Organization", name: "Pixel Art Maker" },
  publisher: { "@type": "Organization", name: "Pixel Art Maker" },
};

export default function PhotoToPixelArtGuide() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Pixel Art Maker guide · 6 minute read</p>
          <h1>How to turn a photo into pixel art</h1>
          <p className="lead">A good photo-to-pixel-art conversion keeps the subject recognizable while simplifying detail into a deliberate grid. The most useful controls are pixel size, palette size and dithering—and the best settings depend on the image.</p>
          <p>Ready to try it? The <Link href="/pixel-art-editor">image to pixel art converter</Link> runs this whole workflow in your browser.</p>
          <p>Pixel art is often associated with games, but a pixel treatment can also be used for profile images, posters, mockups and visual experiments. A converter gives you a starting point. Treat the result as a design choice rather than assuming one preset will work for every photograph.</p>

          <div className="my-8 rounded-2xl border border-accent-cyan/20 bg-charcoal-800 p-5 sm:p-6">
            <p className="!m-0 text-sm font-semibold text-accent-ivory">Quick start</p>
            <p className="!mb-4 !mt-2 text-sm leading-6 text-muted-foreground">Choose a clear image, begin with a moderate pixel size and palette limit, then compare the output with the source before exporting.</p>
            <Link href="/pixel-art-editor" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900"><ImagePlus size={15} /> Try Pixel Art Maker</Link>
          </div>

          <h2>1. Start with a readable source image</h2>
          <p>Choose an image where the subject is easy to identify. Strong silhouettes, a clear focal point and a reasonably simple background usually survive a coarse grid better than a busy scene. The editor accepts common image files such as PNG, JPEG and WebP up to 20 MB. Animated GIF files are displayed as a still image by the browser.</p>
          <p>Pixel Art Maker does not include a crop tool, so prepare the framing before you upload. A close crop can make a small face or object more legible. The editor processes images in the browser and caps the longest output side at 2,048 pixels to keep canvas work manageable.</p>

          <h2>2. Choose a pixel size that fits the subject</h2>
          <p>Pixel size controls how many source pixels are grouped into one visual block. A low value preserves fine edges and small features. A larger value makes the grid more obvious and may erase details. Begin around 6–12 pixels for a typical image, then move the slider in both directions and look for the point where the subject still reads clearly.</p>
          <p>Inspect the output at its intended display size. A result that looks clear when zoomed in can become muddy as a small icon. Conversely, an image intended for a large background may benefit from a chunkier pattern.</p>

          <h2>3. Reduce colors with intention</h2>
          <p>The Original palette samples colors from the reduced image and maps them to a limited set of representative colors. A lower palette limit often feels more graphic; a higher one preserves more of the photo&apos;s natural shading. Start with roughly 8–16 colors, then compare with fewer if you want a stronger retro effect.</p>
          <p>Preset palettes—including Game Boy, SNES-inspired, Cyberpunk, Warm, Pastel and Neon Sunset—map the image to a fixed group of colors. These are color treatments, not machine-learning style transfers. Choose a preset that gives the focal subject enough contrast from its background.</p>

          <h2>4. Test dithering on gradients</h2>
          <p>Floyd–Steinberg dithering distributes the color error from one pixel to nearby pixels. With a restricted palette this creates a patterned texture that can suggest intermediate tones in skies, skin or soft shadows. It can also make a clean icon feel noisy. Toggle dithering on and off rather than treating it as a universal quality improvement.</p>

          <AdSlot placement="guide.mid" />

          <h2>5. Compare, then export the format you need</h2>
          <p>Use the original-versus-result comparison to catch lost features and unwanted color shifts. PNG is a convenient lossless format for most workflows. Transparent PNG keeps transparent pixels already present in the source; it does not remove a solid photo background.</p>
          <p>The palette sheet is a 2 × 2 image containing four palette variants of the same artwork. It is useful for comparing options, but it is not an animated sprite sheet. The SVG export uses vector pixel shapes for compact grids; for very detailed grids it embeds the PNG result to avoid producing an enormous SVG file.</p>
          <p>Generated code is provided as a starting point for your project. Check the exported dimensions and test the snippet in your own environment before publishing or shipping it.</p>

          <h2>Best settings for common projects</h2>
          <p>Starting points that work well in the editor — adjust to taste:</p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-muted-foreground">
                  <th className="py-2 pr-4 font-semibold text-accent-ivory">What you are making</th>
                  <th className="py-2 pr-4 font-semibold">Pixel size</th>
                  <th className="py-2 pr-4 font-semibold">Palette limit</th>
                  <th className="py-2 font-semibold">Dithering</th>
                </tr>
              </thead>
              <tbody className="text-muted-foreground">
                <tr className="border-b border-white/5"><td className="py-2 pr-4 text-accent-ivory">Game sprite or emoji</td><td className="py-2 pr-4">6–12 px</td><td className="py-2 pr-4">4–12 colors</td><td className="py-2">Off</td></tr>
                <tr className="border-b border-white/5"><td className="py-2 pr-4 text-accent-ivory">Profile picture or avatar</td><td className="py-2 pr-4">6–10 px</td><td className="py-2 pr-4">12–24 colors</td><td className="py-2">Off or Smooth</td></tr>
                <tr className="border-b border-white/5"><td className="py-2 pr-4 text-accent-ivory">Landscape or scene</td><td className="py-2 pr-4">4–8 px</td><td className="py-2 pr-4">16–32 colors</td><td className="py-2">Smooth</td></tr>
                <tr><td className="py-2 pr-4 text-accent-ivory">Poster or print piece</td><td className="py-2 pr-4">8–16 px</td><td className="py-2 pr-4">16–32 colors</td><td className="py-2">Smooth or Pattern</td></tr>
              </tbody>
            </table>
          </div>

          <h2>A quick checklist</h2>
          <ul>
            <li><Check size={15} /> The subject remains recognizable at the size where the artwork will appear.</li>
            <li><Check size={15} /> The chosen palette gives the focal point enough contrast.</li>
            <li><Check size={15} /> Dithering adds useful texture rather than distracting noise.</li>
            <li><Check size={15} /> The export has the dimensions and transparency your next tool expects.</li>
            <li><Check size={15} /> You have permission to edit and publish the source image.</li>
          </ul>

          <h2>Related reading</h2>
          <p>For export dimensions and the differences between a PNG, SVG and palette sheet, see the <Link href="/guides/pixel-art-export-sizes">pixel art export guide</Link>. For the editor controls, go straight to the <Link href="/pixel-art-editor">Pixel Art Maker editor</Link>.</p>
          <p className="legal-note">Pixel Art Maker is an image pixelation and palette-reduction tool. It does not create new image content.</p>
        </article>
        <RelatedGuides current="photo-to-pixel-art" />
      </main>
      <BreadcrumbSchema items={[{ name: "Guides", url: "/guides" }, { name: "How to turn a photo into pixel art", url: "/guides/photo-to-pixel-art" }]} />
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
    </>
  );
}
