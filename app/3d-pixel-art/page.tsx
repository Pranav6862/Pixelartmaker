import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import AdSlot from "@/components/ads/AdSlot";
import Footer from "@/components/shared/Footer";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  title: "3D Pixel Art Maker & Creator — Free Online Tool",
  description: "Create 3D pixel art from an image with this free online 3D pixel art maker. Build rotatable pixel-block or smooth-solid models and export GLB, OBJ, STL or PNG.",
  alternates: siteUrl ? { canonical: "/3d-pixel-art" } : undefined,
  openGraph: {
    title: "Free 3D Pixel Art Maker & Creator",
    description: "Create a rotatable 3D pixel model from an image with this free online maker. Export GLB, OBJ, STL or PNG in your browser.",
    images: siteUrl ? [`${siteUrl}/examples/showcase-3d.png`] : undefined,
  },
};

const faqs = [
  {
    question: "How do I create 3D pixel art online?",
    answer: "Upload an image to the free online 3D pixel art maker, convert it with the pixel size and palette you want, then switch to 3D. Choose pixel blocks or a smooth solid, rotate the model, and export GLB, OBJ, STL or PNG. Processing happens in your browser.",
  },
  {
    question: "Is this a voxel editor?",
    answer: "No. Pixel Art Maker converts an image into a 3D pixel form automatically — it does not offer hand-placed voxel editing. If you want to sculpt voxels cube by cube, a dedicated voxel editor is the right tool. If you want a photo or illustration turned into a 3D pixel object quickly, this is built for that.",
  },
  {
    question: "What is the difference between pixel blocks and smooth solid?",
    answer: "Pixel blocks rebuild your styled pixels as 3D cubes, so the model keeps the chunky voxel look from every angle. Smooth solid turns the same result into a smooth, continuous object with the pixel colors as its surface — better for prints and polished renders.",
  },
  {
    question: "Which export formats can I download?",
    answer: "GLB and OBJ for 3D software and game engines, STL for 3D printing, and PNG for a flat render of the current view. All exports are created in the browser.",
  },
  {
    question: "Can I use the model in Blender, Unity or Godot?",
    answer: "Yes. The GLB and OBJ files import directly into Blender and common game engines. The model uses your converted pixel colors as its material colors.",
  },
  {
    question: "Why does very large pixel art look simplified in 3D?",
    answer: "To keep the 3D view responsive, very large grids are simplified when the model is built. If you want every cell represented, use a smaller pixel size — it also makes the 3D form read more clearly.",
  },
  {
    question: "Does my image get uploaded?",
    answer: "No. The conversion and the 3D scene run entirely in your browser. Nothing is sent to a server, and closing the tab clears the work unless you downloaded a file.",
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

export default function ThreeDPixelArtPage() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Pixel Art Maker tool</p>
          <h1>3D pixel art maker and creator</h1>
          <p className="lead">
            Use this free online 3D pixel art maker to create a rotatable model from an image. Convert it to
            pixel art, switch to the 3D view, and choose pixel blocks or a smooth solid form. Export your
            3D pixel art as GLB, OBJ, STL or PNG — all in your browser.
          </p>
          <p>
            <Link href="/dashboard" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900 transition hover:brightness-110">
              Open the 3D maker
            </Link>
          </p>

          <h2>What it makes</h2>
          <p>
            Pixel Art Maker&apos;s 3D view rebuilds your converted pixel art as a solid 3D form. Two forms are
            available at any time: <strong>pixel blocks</strong>, which stack your styled pixels as cubes for
            a classic voxel look, and <strong>smooth solid</strong>, which turns the same result into a
            smooth object with your pixel colors as its surface. Both carry real depth — drag to rotate and
            the silhouette holds up from every angle.
          </p>
          <figure className="not-prose my-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="examples/showcase-3d.png" alt="Pixel Art Maker 3D pixel art model of a crystal sword rendered with depth and shading" width={1200} height={750} loading="lazy" className="w-full rounded-xl border border-white/10" />
            <figcaption className="mt-2 text-xs text-muted-foreground">
              A converted crystal sword shown as a 3D pixel form — the model can be rotated to any angle in the editor.
            </figcaption>
          </figure>

          <h2>From image to 3D in four steps</h2>
          <ol>
            <li><strong>Convert</strong> — drop an image into the editor and tune pixel size, palette and dithering until the 2D result reads well.</li>
            <li><strong>Switch to 3D</strong> — one button rebuilds the result as a 3D form in the 3D view.</li>
            <li><strong>Pick a form</strong> — pixel blocks for the voxel look, smooth solid for a polished object.</li>
            <li><strong>Export</strong> — download GLB, OBJ or STL, or a PNG render of the angle you like.</li>
          </ol>

          <AdSlot placement="land.mid" />

          <h2>Export formats and where they go</h2>
          <ul>
            <li><strong>GLB</strong> — the standard handoff to Blender and game engines like Unity and Godot. Colors travel with the model.</li>
            <li><strong>OBJ</strong> — a widely supported mesh format for 3D software and pipelines that prefer it.</li>
            <li><strong>STL</strong> — for 3D printing. Slice it and print a solid version of your pixel art.</li>
            <li><strong>PNG</strong> — a flat render of the current view, useful for previews and posts.</li>
          </ul>

          <h2>What people make with it</h2>
          <ul>
            <li><strong>Game props and hero items</strong> — a pixel-art sword or potion becomes a rotatable 3D asset for your game.</li>
            <li><strong>3D prints</strong> — turn a portrait, logo or drawing into a printable object via STL.</li>
            <li><strong>Portfolio renders and posts</strong> — the smooth solid form shaded from any angle makes a striking showcase image.</li>
          </ul>

          <h2>Privacy</h2>
          <p>
            The whole pipeline runs in your browser: the conversion, the 3D scene and the export files are
            built on your device. Nothing is uploaded, and closing the tab clears the work unless you
            downloaded a file.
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
            <li><Link href="/image-to-pixel-art">Image to pixel art converter</Link> — start with the 2D conversion.</li>
            <li><Link href="/guides/pixel-art-export-sizes">Export sizes guide</Link> — PNG, SVG and code exports in detail.</li>
            <li><Link href="/guides/photo-to-pixel-art">Photo to pixel art guide</Link> — get the best source result before going 3D.</li>
          </ul>
        </article>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <Footer />
    </>
  );
}
