import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import AdSlot from "@/components/ads/AdSlot";
import BreadcrumbSchema from "@/components/shared/BreadcrumbSchema";
import RelatedGuides from "@/components/guides/RelatedGuides";

export const metadata: Metadata = {
  title: "Fix Muddy Pixel Art - Why Conversions Lose Clarity",
  description: "Muddy pixel art usually comes from too many colors, too fine a grid or noisy dithering. Learn the fix order that restores crisp, readable blocks.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/guides/fix-muddy-pixel-art" } : undefined,
};

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Fix muddy pixel art: why conversions lose clarity",
  description: "Muddy pixel art usually comes from too many colors, too fine a grid or noisy dithering. Learn the fix order that restores crisp, readable blocks.",
  author: { "@type": "Organization", name: "Pixel Art Maker" },
  publisher: { "@type": "Organization", name: "Pixel Art Maker" },
};

export default function FixMuddyGuide() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Pixel Art Maker guide · 4 minute read</p>
          <h1>Fix muddy pixel art</h1>
          <p className="lead">
            When a conversion comes out soft, noisy or hard to read, the cause is almost always the
            settings — not the converter. This guide gives the fix order that restores crisp blocks,
            in the sequence that works fastest.
          </p>

          <h2>What &ldquo;muddy&rdquo; looks like</h2>
          <p>
            Good pixel art is built from flat, hard-edged cells: the silhouette reads instantly and each
            block is one clean color. Muddy output is the opposite — colors bleed into speckle, shapes
            blur together, and the image reads as a noisy photo at small size. Because the conversion
            keeps edges hard, muddiness comes from asking the grid to carry too much information at once.
          </p>

          <h2>The fix order</h2>
          <p>
            Work through these in sequence. Changing them out of order usually just moves the noise around.
          </p>
          <ol>
            <li>
              <strong>Reduce colors first.</strong> Lower the palette limit to 8–16 colors. Every extra
              color is another shade competing for a cell, and that competition is what produces speckle.
              A tight palette forces flat regions and instantly cleans up most muddy results.
            </li>
            <li>
              <strong>Then make the grid coarser.</strong> Reduce the pixel size so the image uses fewer,
              larger cells. Sixteen cells across read as an icon; sixty-four keep a face. If fine detail
              is already lost, adding more cells only adds noise — go coarser instead.
            </li>
            <li>
              <strong>Turn dithering off, then add it back only if needed.</strong> Dithering suggests
              gradients by weaving two colors together — useful for skies and skin, harmful when it
              sprinkles texture across a shape that should be flat. Start with it off; if flat areas show
              visible banding stripes, enable Floyd–Steinberg. Bayer adds a fixed retro texture instead.
            </li>
            <li>
              <strong>Consider a fixed palette.</strong> A preset like Game Boy or SNES-inspired gives
              every cell a cohesive set of colors to land on, which removes the mixed-shade look that
              free-form palettes can leave behind.
            </li>
            <li>
              <strong>Finally, check the source image.</strong> Clear subjects with strong contrast
              convert best. Busy backgrounds and heavy camera noise will fight the grid — crop to the
              subject, or remove the background before converting.
            </li>
          </ol>

          <AdSlot placement="guide.mid" />

          <h2>What not to do</h2>
          <p>
            Do not chase resolution first. Widening the grid before reducing colors brings the photo
            noise straight back. And do not feed an exported preview back through the converter: the
            preview is already a pixelated image, so a second pass produces cells of cells. Always export
            the true pixel size for reuse.
          </p>

          <h2>Keeping the result crisp</h2>
          <p>
            Exports are enlarged with nearest-neighbour rendering, so edges stay sharp at any size. If a
            downstream tool blurs your art, its scaling is the problem — the{" "}
            <Link href="/guides/pixel-art-export-sizes">export sizes guide</Link> covers how to keep files
            crisp across common workflows.
          </p>

          <h2>Keep going</h2>
          <ul>
            <li><Link href="/guides/pixel-art-color-palettes">Choosing a color palette</Link> — how limits create hierarchy and contrast.</li>
            <li><Link href="/guides/floyd-steinberg-dithering">Dithering, explained</Link> — when error diffusion helps and when it hurts.</li>
            <li><Link href="/pixel-art-editor">Image to pixel art converter</Link> — try the fix order on your own image.</li>
          </ul>
        </article>
        <RelatedGuides current="fix-muddy-pixel-art" />
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <BreadcrumbSchema items={[{ name: "Guides", url: "/guides" }, { name: "Fix muddy pixel art", url: "/guides/fix-muddy-pixel-art" }]} />
      <Footer />
    </>
  );
}
