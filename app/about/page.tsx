import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";

export const metadata: Metadata = {
  title: "About Pixel Art Garden",
  description: "Learn what Pixel Art Garden does, how its browser-based pixel art editor works and what it does not do.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/about" } : undefined,
};

export default function AboutPage() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">About</p>
          <h1>Small pixels. Clear tools.</h1>
          <p className="lead">Pixel Art Garden is a browser-based image-to-pixel-art editor for people who want a quick, hands-on way to explore a retro look.</p>
          <h2>What the tool does</h2>
          <p>Open an image, adjust the pixel size, choose a color palette and decide whether Floyd–Steinberg dithering helps. The editor shows a live result and can export a PNG, a four-palette comparison sheet, an SVG representation and code snippets for common creative workflows.</p>
          <h2>How images are handled</h2>
          <p>The current editor processes image pixels with the browser canvas API. It does not upload selected images to a Pixel Art Garden image-processing server. The editor can save a project file to your device if you choose; it does not create an online account or cloud library.</p>
          <h2>What Pixel Art Garden is not</h2>
          <p>Pixel Art Garden is a pixelation and palette-reduction tool. It is not a generative image model, a background-removal service or a substitute for hand-authored pixel art. Preset names describe color palettes, not transformations that imitate a particular artist or studio.</p>
          <p>We aim to make the workflow understandable: controls should describe what they change, exports should say what they contain, and limitations should be visible rather than hidden.</p>
          <div className="mt-9 rounded-2xl border border-white/10 bg-charcoal-800 p-5">
            <h2 className="!mt-0">Try the editor</h2>
            <p className="!mb-4">Use a copy of an image you have permission to edit. Your image stays in your browser while you work.</p>
            <Link href="/dashboard" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900 transition hover:brightness-110">Open Pixel Art Garden</Link>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
