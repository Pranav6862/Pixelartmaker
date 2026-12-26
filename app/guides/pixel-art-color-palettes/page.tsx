import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import BreadcrumbSchema from "@/components/shared/BreadcrumbSchema";
import AdSlot from "@/components/ads/AdSlot";
import RelatedGuides from "@/components/guides/RelatedGuides";

export const metadata: Metadata = {
  title: "Choosing a Color Palette for Pixel Art",
  description: "A practical guide to limited color palettes, contrast and palette reduction when turning a photo into pixel art.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/guides/pixel-art-color-palettes" } : undefined,
};

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Choosing a color palette for pixel art",
  description: "A practical guide to limited color palettes, contrast and palette reduction when turning a photo into pixel art.",
  author: { "@type": "Organization", name: "Pixel Art Maker" },
  publisher: { "@type": "Organization", name: "Pixel Art Maker" },
};

export default function PixelPaletteGuide() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Pixel Art Maker guide · Color</p>
          <h1>Choosing a color palette for pixel art</h1>
          <p className="lead">A limited palette can make pixel art feel deliberate. The goal is not simply to use fewer colors; it is to keep enough contrast to separate the subject, background and important details.</p>
          <p>Photos contain thousands of subtle color variations. A pixel-art conversion samples a smaller grid and maps its colors to a shorter list. The result can look unified and graphic, but aggressive color reduction can also flatten a face, merge a shape into its background or remove a useful highlight. Palette choice is a balance between simplicity and readability.</p>

          <h2>Think in color roles first</h2>
          <p>Before comparing exact swatches, identify the jobs the colors need to do. A small scene may need a dark outline or shadow, a mid-tone for the main object, a lighter surface and one accent color. The darkest and lightest colors help establish a value range; the accent helps the focal point stand out. One color can do more than one job, but a palette needs enough separation for neighboring forms to remain distinct.</p>
          <p>Value contrast often matters more than hue. Two colors can be different hues and still have similar brightness, making an edge disappear when viewed small. Squint at the preview or temporarily imagine it in grayscale: if the important shapes merge, adjust the palette or source before adding more colors.</p>

          <h2>Sampled palette or fixed preset?</h2>
          <p>In Pixel Art Maker, Original builds a representative palette from the reduced image. It is useful when you want to keep the photo&apos;s own color character while limiting the number of colors. Lowering the palette limit makes the result simpler; raising it preserves more of the original shading.</p>
          <p>Preset palettes use fixed groups of colors. Game Boy is a green handheld treatment; SNES-inspired, Cyberpunk, Warm, Pastel and Neon Sunset are broader curated mappings. Neon Sunset carries the bold pink, purple and orange glow that is popular in current game-trailer art. A fixed palette can make unrelated parts of an image feel connected, but it may shift colors noticeably. Compare the result with the original rather than assuming a preset will suit every subject.</p>

          <h2>How many colors should you use?</h2>
          <p>There is no universal color count. A clear icon may work with four or eight colors, while a photograph with soft lighting may need more to keep important shading. Start in the middle—around 8–16 colors—then compare a lower setting. If the image feels muddy, check contrast and pixel size before simply increasing the palette limit: too many details or too coarse a grid can be the real cause.</p>
          <p>Pixel Art Maker treats the limit as a maximum. Fixed palettes contain only the colors available in that preset, so increasing the limit above a preset&apos;s palette size does not invent new colors.</p>

          <AdSlot placement="guide.mid" />

          <h2>When dithering changes the palette result</h2>
          <p>Dithering distributes color error to nearby pixels. With a small palette it can suggest an intermediate tone through a pattern of neighboring colors. This can help a sky or softly shaded surface, but it can make a small face or clean logo look speckled. Test it both ways at your final display size.</p>
          <p>Pixel size and color count work together. A fine pixel grid preserves edges but can make photographic texture busy. A larger grid removes detail and may make a very small palette more convincing. Adjust one setting at a time so you can tell which change improved the image.</p>

          <h2>A simple palette workflow</h2>
          <ol>
            <li>Upload a clearly framed source with a distinct subject.</li>
            <li>Set a moderate pixel size so the subject still reads.</li>
            <li>Begin with Original and a middle-range color limit.</li>
            <li>Try a preset if you want a more unified retro color direction.</li>
            <li>Toggle dithering and compare the preview at its intended size.</li>
            <li>Export two options and inspect them in the application where they will be used.</li>
          </ol>

          <h2>Keep the original nearby</h2>
          <p>Color reduction is lossy by design: the output contains fewer colors than the source. Keep an untouched copy of the original file and save a Pixel Art Maker project if you want to return to the same settings. You can use the editor&apos;s side-by-side comparison to spot unwanted color shifts before exporting.</p>
          <p>Continue with the <Link href="/guides/floyd-steinberg-dithering">dithering guide</Link> or open the <Link href="/pixel-art-editor">Pixel Art Maker editor</Link> to try a palette on your image.</p>
        </article>
        <RelatedGuides current="pixel-art-color-palettes" />
      </main>
      <BreadcrumbSchema items={[{ name: "Guides", url: "/guides" }, { name: "Choosing a color palette", url: "/guides/pixel-art-color-palettes" }]} />
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
    </>
  );
}
