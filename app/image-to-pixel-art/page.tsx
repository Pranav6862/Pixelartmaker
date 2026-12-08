import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import AdSlot from "@/components/ads/AdSlot";
import Footer from "@/components/shared/Footer";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  title: "Image to Pixel Art Maker & Converter — Free Online",
  description: "Make pixel art from photos, PNG, JPG, WebP or GIF in your browser. Adjust pixel size, colors and dithering, then export PNG, SVG or code with no sign-up.",
  alternates: siteUrl ? { canonical: "/image-to-pixel-art" } : undefined,
  openGraph: {
    title: "Image to Pixel Art Converter — Pixel Art Maker",
    description: "Turn any photo into crisp pixel art in your browser. Free, private, no upload.",
    images: siteUrl ? [`${siteUrl}/examples/example-ginger-cat-warm-pixels.png`] : undefined,
  },
};

const faqs = [
  {
    question: "What image formats can I convert?",
    answer: "PNG, JPEG, WebP, GIF, BMP and AVIF. The browser decodes the file locally, so anything your browser can open can be converted. Very large images are scaled down before the pixel grid is applied.",
  },
  {
    question: "Is the converter free?",
    answer: "Yes. The converter, the palettes, the dithering modes and every export are free to use, with no account and no sign-up.",
  },
  {
    question: "Does the converter upload my image?",
    answer: "The editor processes your selected image in the browser and does not intentionally send it to Pixel Art Maker's image-processing service. Advertising, hosting, or analytics providers may still receive page and browser information; see the privacy policy for details.",
  },
  {
    question: "How do I get the best-looking result?",
    answer: "The before-and-after compare shows each change immediately. If the result still looks soft or muddy, the fix-muddy-pixel-art guide gives the exact fix order.",
  },
  {
    question: "Can I use the exported pixel art commercially?",
    answer: "Yes. The exported art is yours to use in personal and commercial projects. You are responsible for holding the rights to the image you convert.",
  },
  {
    question: "What is the difference between dithering modes?",
    answer: "Off keeps one solid color per cell. Floyd–Steinberg spreads color differences into a fine texture that suggests gradients. Bayer uses a fixed ordered pattern, which reads as deliberate retro texture. All three are explained in the dithering guide.",
  },
];

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: { "@type": "Answer", text: faq.answer },
  })),
};

const examples = [
  {
    before: "examples/example-ginger-cat.webp",
    after: "examples/example-ginger-cat-warm-pixels.png",
    beforeAlt: "Photo of a ginger cat curled up, before conversion",
    afterAlt: "The same ginger cat converted to pixel art with the Warm palette",
    caption: "Warm palette · 16 colors · Floyd–Steinberg dithering",
  },
  {
    before: "examples/example-coastal-landscape.webp",
    after: "examples/example-coastal-landscape-snes-pixels.png",
    beforeAlt: "Photo of a coastal landscape with rocks and sea, before conversion",
    afterAlt: "The same coastal landscape converted to pixel art with the SNES-inspired palette",
    caption: "SNES-inspired palette · 16 colors · Bayer dithering",
  },
  {
    before: "examples/crystal-sword.webp",
    after: "examples/example-crystal-sword-neon-pixels.png",
    beforeAlt: "Fantasy sword illustration with a glowing crystal, before conversion",
    afterAlt: "The same fantasy sword converted to pixel art with the Neon Sunset palette",
    caption: "Neon Sunset palette · 16 colors · Floyd–Steinberg dithering",
  },
];

export default function ImageToPixelArtPage() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Pixel Art Maker tool</p>
          <h1>Image to pixel art converter</h1>
          <p className="lead">
            Use this free image to pixel art maker to turn a photo, illustration or screenshot into pixel
            art in your browser. Set the pixel size, choose original or retro palette colors, adjust
            dithering, compare the result, then download PNG, SVG or code. No account is needed.
          </p>
          <p>
            <Link href="/dashboard" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900 transition hover:brightness-110">
              Open the converter
            </Link>
          </p>
          <p>
            Prefer to read first? The <Link href="/guides/photo-to-pixel-art">step-by-step guide</Link> walks
            through the whole conversion, or see real before-and-after results below.
          </p>

          <h2>Real conversions, made with this tool</h2>
          <p>Every pair below was produced by Pixel Art Maker&apos;s own converter from the source image on the left. The caption lists the exact settings.</p>
          {examples.map((example) => (
            <figure key={example.after} className="not-prose my-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={example.before} alt={example.beforeAlt} width={700} height={420} loading="lazy" className="w-full rounded-xl border border-white/10 object-cover" />
                  <p className="mt-1.5 text-[11px] text-muted-foreground">Source image</p>
                </div>
                <div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={example.after} alt={example.afterAlt} width={700} height={420} loading="lazy" className="w-full rounded-xl border border-white/10 object-cover" style={{ imageRendering: "pixelated" }} />
                  <p className="mt-1.5 text-[11px] text-muted-foreground">Pixel Art Maker result</p>
                </div>
              </div>
              <figcaption className="mt-2 text-xs text-muted-foreground">{example.caption}</figcaption>
            </figure>
          ))}

          <h2>How to convert an image to pixel art</h2>
          <ol>
            <li><strong>Open the converter</strong> and choose a PNG, JPEG, WebP, GIF, BMP or AVIF image. The editor reads it in your browser.</li>
            <li><strong>Set the pixel size</strong> — smaller block sizes create a finer grid and keep more detail; larger sizes make chunkier pixels. The right balance depends on the subject and where you will use the result.</li>
            <li><strong>Choose a palette</strong> (Game Boy, SNES-inspired, Neon Sunset and more) or keep the original colors, and pick a dithering mode.</li>
            <li><strong>Compare and export</strong>. The before-and-after view shows exactly what changed; download the result as PNG, transparent PNG, SVG or code.</li>
          </ol>

          <AdSlot placement="land.mid" />

          <h2>Controls and exports</h2>
          <p>
            The editor previews every change instantly. Pixel size reshapes the grid; the palette limit
            controls how many colors survive; dithering decides how those colors blend. Undo and redo cover
            every step, and the Remove background option (beta) isolates the subject before converting.
          </p>
          <h2>Seven built-in palettes and a quick comparison download</h2>
          <p>Choose from <strong>Original</strong> (colors sampled from the image), <strong>Game Boy</strong>, <strong>SNES-inspired</strong>, <strong>Cyberpunk</strong>, <strong>Warm</strong>, <strong>Pastel</strong> and <strong>Neon Sunset</strong>. Select a palette, adjust the color limit and dithering, and preview the result before exporting.</p>
          <p>The <strong>Palette sheet</strong> button quickly downloads one 2 × 2 PNG with four variations: Original, Game Boy, SNES-inspired and Warm. The other built-in palettes can be selected and downloaded individually as PNG. The comparison sheet currently contains four looks, not all seven in one file.</p>
          <p>
            Exports cover the common workflows: a plain <strong>PNG</strong> for general use, a{" "}
            <strong>transparent PNG</strong> that preserves existing alpha, a crisp <strong>SVG</strong> for
            scalable layouts, a 2 × 2 <strong>palette sheet</strong> comparing four palettes at once, and{" "}
            <strong>code snippets</strong> in CSS, HTML Canvas, JavaScript, SVG, Python and p5.js. The{" "}
            <Link href="/guides/pixel-art-export-sizes">export sizes guide</Link> explains dimensions and
            limitations.
          </p>

          <h2>Choose a pixel art style</h2>
          <p>Start with the look you want, then tune the controls for your image. A preset changes pixel size, palette, color limit and dithering together; it is a starting point, not a one-click guarantee, because photos and illustrations contain different detail and contrast.</p>
          <ul>
            <li><strong>Photo:</strong> a finer grid and more colors help retain facial features, lighting and natural tones.</li>
            <li><strong>Avatar or game sprite:</strong> chunkier blocks and dithering turned off often make the silhouette and small shapes easier to read.</li>
            <li><strong>Handheld or 16-bit look:</strong> try the built-in Game Boy or SNES-inspired palette, then compare the result at its intended display size.</li>
          </ul>

          <h2>Image to pixel art generator for Minecraft references</h2>
          <p>Use the converter to simplify a character, logo or landscape into a block-style reference for a Minecraft build. Tune the grid and colors until the shapes are easy to follow, then export a PNG to view beside your game. This creates a pixel-art image, not a Minecraft schematic, world file or automatic in-game build.</p>

          <h2>Go from pixel art to a 3D model</h2>
          <p>Pixel Art Maker can take the same converted image beyond a flat PNG: open the 3D view to rotate it as pixel blocks or a smooth solid, then export a GLB, OBJ or STL model. This is useful for exploring a game prop or printable form, alongside the PNG, SVG, palette-sheet and code exports. See the <Link href="/3d-pixel-art">3D pixel art maker</Link> for details.</p>

          <h2>What people make with it</h2>
          <ul>
            <li><strong>Profile pictures and avatars</strong> — a 32–64 cell grid reads clearly at chat size.</li>
            <li><strong>Game jam sprites and reference art</strong> — convert a photo into a base grid, then refine it in your editor.</li>
            <li><strong>Posters and gifts</strong> — print a pixelated portrait, or compare palettes on the palette sheet before choosing.</li>
            <li><strong>Retro edits</strong> — apply a console palette like Game Boy or SNES-inspired to any image for a consistent retro look.</li>
          </ul>

          <h2>How your image is handled</h2>
          <p>
            The editor processes the selected image in your browser and does not intentionally upload it to
            Pixel Art Maker&apos;s image-processing service. This does not mean the website collects no data:
            hosting, advertising or analytics providers may process technical and page-use information when
            their services run. Review the <Link href="/privacy">privacy policy</Link> before using the tool,
            especially with sensitive images.
          </p>

          <h2>Frequently asked questions</h2>
          {faqs.map((faq) => (
            <details key={faq.question} className="group rounded-xl border border-white/5 bg-charcoal-800 px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-accent-ivory marker:hidden">
                {faq.question}
                <span className="text-accent-cyan transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{faq.answer}</p>
            </details>
          ))}

          <h2>Keep going</h2>
          <ul>
            <li><Link href="/3d-pixel-art">3D pixel art maker</Link> — turn the same conversion into a rotatable 3D model with GLB, OBJ and STL exports.</li>
            <li><Link href="/guides/pixel-art-color-palettes">Color palette guide</Link> — how palette choice changes the mood.</li>
            <li><Link href="/guides/floyd-steinberg-dithering">Dithering guide</Link> — when dithering helps and when it adds noise.</li>
            <li><Link href="/guides/fix-muddy-pixel-art">Fix muddy pixel art</Link> — the fix order when a conversion loses clarity.</li>
          </ul>
        </article>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <Footer />
    </>
  );
}
