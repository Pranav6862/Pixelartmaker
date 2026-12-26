import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import BreadcrumbSchema from "@/components/shared/BreadcrumbSchema";
import AdSlot from "@/components/ads/AdSlot";
import RelatedGuides from "@/components/guides/RelatedGuides";

export const metadata: Metadata = {
  title: "Floyd-Steinberg Dithering Explained",
  description: "Learn how Floyd-Steinberg error diffusion works, when it helps a pixel-art conversion and how to avoid a noisy result.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/guides/floyd-steinberg-dithering" } : undefined,
};

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Floyd–Steinberg dithering, explained",
  description: "Learn how Floyd–Steinberg error diffusion works, when it helps a pixel-art conversion and how to avoid a noisy result.",
  author: { "@type": "Organization", name: "Pixel Art Maker" },
  publisher: { "@type": "Organization", name: "Pixel Art Maker" },
};

export default function DitheringGuide() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Pixel Art Maker guide · Technique</p>
          <h1>Floyd–Steinberg dithering, explained</h1>
          <p className="lead">Dithering uses a pattern of nearby colors to suggest shades that are missing from a limited palette. Floyd–Steinberg is an error-diffusion method: it passes part of each pixel&apos;s color error forward through the image.</p>
          <p>When a source pixel is mapped to its nearest available palette color, the difference between the source and chosen color is an error. Floyd–Steinberg distributes that difference to neighboring pixels using four weights: 7/16 to the next pixel on the same row, then 3/16, 5/16 and 1/16 across the next row. The later pixels are adjusted before their own palette color is chosen.</p>
          <p>This creates a recognizable, fine-grained pattern. The pattern can make an image with few colors appear to contain smoother tonal transitions, but it does not create new colors. It trades smooth gradients for texture.</p>

          <h2>When dithering can help</h2>
          <p>Try dithering on skies, soft shadows, water or broad gradients where a restricted palette creates visible bands. It can also add an intentionally retro texture to a photo-derived image. The effect is usually most visible when the palette limit is low and the source contains gradual changes in tone.</p>
          <p>It is not automatically an improvement. Small faces, typography, clean logos and high-contrast icons often benefit from clear solid color regions. Dithering may break up a delicate edge or make an already detailed image look grainy.</p>

          <h2>How to test it in Pixel Art Maker</h2>
          <ol>
            <li>Choose a source with some smooth tonal areas.</li>
            <li>Set the pixel size and palette limit first; those determine the grid and available colors.</li>
            <li>Look at the preview with dithering off, then turn on Floyd–Steinberg dithering.</li>
            <li>Compare both versions at the intended display size, not only while zoomed in.</li>
            <li>Keep the cleaner version if the added pattern hides the subject.</li>
          </ol>

          <AdSlot placement="guide.mid" />

          <h2>Dithering and transparency</h2>
          <p>The Pixel Art Maker editor skips fully transparent grid pixels during color mapping and retains the source alpha values in the result. Transparent PNG export preserves existing transparency. It does not detect a background or make an opaque image transparent.</p>

          <h2>How it differs from ordered dithering</h2>
          <p>Floyd–Steinberg is an error-diffusion method: the pattern depends on earlier pixel decisions as the algorithm moves across rows. Ordered dithering uses a repeating threshold matrix, often producing a more regular pattern. Pixel Art Maker currently implements Floyd–Steinberg only; the dithering switch does not select between several algorithms.</p>

          <h2>Common problems</h2>
          <h3>The result looks too noisy</h3>
          <p>Turn dithering off, increase the palette limit or choose a larger pixel size to simplify detail. If the source itself is heavily textured, start with a cleaner crop or illustration.</p>
          <h3>Gradients still look harsh</h3>
          <p>Try a few more colors and compare dithering on and off. Some gradients need more palette steps; dither patterns cannot rescue every source or palette.</p>
          <h3>Edges look unclear</h3>
          <p>Check the silhouette, value contrast and pixel size. The dithering toggle is a texture treatment, not an edge detector or a background-removal feature.</p>

          <h2>Related guides</h2>
          <p>Learn how to choose a <Link href="/guides/pixel-art-color-palettes">pixel art color palette</Link>, read the <Link href="/guides/photo-to-pixel-art">photo conversion guide</Link> or try the control in the <Link href="/pixel-art-editor">editor</Link>.</p>
        </article>
        <RelatedGuides current="floyd-steinberg-dithering" />
      </main>
      <BreadcrumbSchema items={[{ name: "Guides", url: "/guides" }, { name: "Floyd–Steinberg dithering", url: "/guides/floyd-steinberg-dithering" }]} />
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
    </>
  );
}
