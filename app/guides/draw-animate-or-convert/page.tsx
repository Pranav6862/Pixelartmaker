import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import BreadcrumbSchema from "@/components/shared/BreadcrumbSchema";
import RelatedGuides from "@/components/guides/RelatedGuides";

export const metadata: Metadata = {
  title: "Draw, Animate, or Convert? Choosing a Pixel Art Approach",
  description:
    "Drawing editors, sprite animation tools and photo-to-pixel converters do different jobs. Learn which approach fits your project and what image conversion can and cannot do.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/guides/draw-animate-or-convert" } : undefined,
};

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Draw, animate, or convert? Choosing a pixel art approach",
  description:
    "Drawing editors, sprite animation tools and photo-to-pixel converters do different jobs. Learn which approach fits your project and what image conversion can and cannot do.",
  author: { "@type": "Organization", name: "Pixel Art Maker" },
  publisher: { "@type": "Organization", name: "Pixel Art Maker" },
};

export default function DrawAnimateOrConvertGuide() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Pixel Art Maker guide · 4 minute read</p>
          <h1>Draw, animate, or convert? Choosing a pixel art approach</h1>
          <p className="lead">
            If you already have an image — a photo, sketch, logo or screenshot — you want a
            converter. If you are designing a character pixel by pixel, you want a drawing editor.
            If you need a walk cycle, you want a sprite animation tool. This guide matches each job
            to the right approach, and shows what to do after converting.
          </p>

          <h2>Three different jobs</h2>
          <p>
            <strong>A drawing editor</strong> gives you a blank grid and pencil, fill and shape
            tools, and you place every pixel yourself. It is the right choice for original
            characters, icons and scenes designed cell by cell. The control is total, and the work
            is slow by nature.
          </p>
          <p>
            <strong>A sprite animation tool</strong> adds a frame timeline — usually with onion
            skinning — and exports sprite sheets or animated GIFs. It is the right choice for walk
            cycles, animated emotes and anything that moves.
          </p>
          <p>
            <strong>An image converter</strong> rebuilds an existing image on a pixel grid: it
            reduces the picture to a chosen grid size and palette in seconds. It is the right
            choice when the artwork already exists and you want the retro look, not a redraw.
            Pixel Art Maker is a converter — it does not include pencil tools or a frame timeline,
            and it says so here so you can pick the right class of tool on the first try.
          </p>

          <h2>When conversion is the right call</h2>
          <p>
            Conversion shines whenever a real image is your starting point. Portraits and pet
            photos become avatars and gifts. Logos and icons get a crisp retro restyle. Photos of
            stone, wood or foliage become game textures. Screenshots and mockups turn into styled
            blog headers. The workflow is the same every time: drop the image in, tune the grid and
            palette, compare with the original, download — a handful of experiments in a minute,
            not an afternoon.
          </p>

          <h2>What to tune after converting</h2>
          <ul>
            <li>
              <strong>Pixel size.</strong> Small grids read as icons and sprites; larger grids keep
              faces and detail. The{" "}
              <Link href="/guides/photo-to-pixel-art">photo-to-pixel-art guide</Link> has a
              settings table for common projects.
            </li>
            <li>
              <strong>Palette limit and presets.</strong> Capping colors at 4–32 forces flat,
              readable regions; presets like Game Boy or SNES-inspired unify the whole picture.
              See <Link href="/guides/pixel-art-color-palettes">choosing a color palette</Link>.
            </li>
            <li>
              <strong>Dithering.</strong> Off for clean blocks, Floyd–Steinberg for smoother
              gradients, Bayer for deliberate retro texture. See{" "}
              <Link href="/guides/floyd-steinberg-dithering">dithering, explained</Link>.
            </li>
            <li>
              <strong>Cleanup.</strong> If the result looks soft or noisy, follow the fix order in{" "}
              <Link href="/guides/fix-muddy-pixel-art">fix muddy pixel art</Link>.
            </li>
          </ul>

          <h2>Transparency and exports</h2>
          <p>
            The transparent PNG export keeps transparency that already exists in your source; for
            opaque photos, the background removal toggle (beta) can cut the subject out first. From
            there you can download a lossless PNG, a four-palette comparison sheet, scalable SVG
            artwork, or ready-to-paste code in CSS, HTML, JavaScript, SVG, Python/Pillow and p5.js.{" "}
            <Link href="/guides/pixel-art-export-sizes">The export guide</Link> compares the
            formats.
          </p>

          <h2>Getting the art into a game or website</h2>
          <p>
            For games, export a transparent PNG sprite and drop it into your engine, or build tiles
            from a converted texture. For websites, SVG scales to any layout without blur, CSS can
            display the art with <code>image-rendering: pixelated</code>, and the code exports
            copy straight into a page or canvas. To present the result as an object, the 3D view
            turns it into a rotatable pixel model with GLB, OBJ and STL downloads — see the{" "}
            <Link href="/3d-pixel-art">3D pixel art maker</Link>.
          </p>

          <h2>A quick decision list</h2>
          <ul>
            <li>I have a photo, logo or screenshot → convert it with the{" "}<Link href="/pixel-art-editor">image to pixel art converter</Link>.</li>
            <li>I am designing a character pixel by pixel → use a drawing editor.</li>
            <li>I need a walk cycle or animated GIF → use a sprite animation tool.</li>
            <li>I want to show the result as a 3D object → convert, then open the{" "}<Link href="/3d-pixel-art">3D view</Link>.</li>
          </ul>

          <h2>Keep going</h2>
          <ul>
            <li>
              <Link href="/guides/photo-to-pixel-art">Turn a photo into pixel art</Link> — the full
              workflow and best settings.
            </li>
            <li>
              <Link href="/guides/pixel-art-export-sizes">Export sizes and formats</Link> — PNG,
              SVG, code and the palette sheet.
            </li>
            <li>
              <Link href="/pixel-art-editor">Image to pixel art converter</Link> — try the
              workflow on your own image.
            </li>
          </ul>
        </article>
        <RelatedGuides current="draw-animate-or-convert" />
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <BreadcrumbSchema items={[{ name: "Guides", url: "/guides" }, { name: "Draw, animate, or convert", url: "/guides/draw-animate-or-convert" }]} />
      <Footer />
    </>
  );
}
