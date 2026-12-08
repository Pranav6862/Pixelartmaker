import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";

export const metadata: Metadata = {
  title: "About Pixel Art Maker",
  description: "Learn what Pixel Art Maker does, how its browser-based pixel art editor works and what it does not do.",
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
          <p className="lead">Pixel Art Maker is a browser-based image-to-pixel-art editor for people who want a quick, hands-on way to explore a retro look.</p>
          <h2>What the tool does</h2>
          <p>Open an image, adjust the pixel size, choose a color palette and decide whether Floyd–Steinberg dithering helps. The editor shows a live result and can export a PNG, a four-palette comparison sheet, an SVG representation and code snippets for common creative workflows.</p>
          <h2>How images and privacy work</h2>
          <p>The editor processes selected image pixels in your browser with the Canvas API and does not intentionally upload them to a Pixel Art Maker image-processing service. There is no account registration or cloud image library in the current editor. This does not mean that no information is processed: the hosting provider and, when enabled, Google advertising or analytics services may receive technical, browser, page-use or ad-interaction information. The advertising script is controlled by the browser preference prompt. Providers may process information under their own policies, and we may not see every detail.</p>
          <p>Read the full <Link href="/privacy">Privacy Policy</Link> for details about images, advertising, local storage, third-party providers and your choices.</p>
          <h2>Children’s privacy</h2>
          <p>Pixel Art Maker is a general-purpose creative tool, not a service designed specifically for children. The site does not ask for a child’s age and has no age gate or child account flow. The editor does not intentionally send selected images to our image-processing service, but hosting and advertising providers may process browser or page information as explained in the Privacy Policy. Adults should supervise children’s use and avoid entering personal information. Parents or guardians with a privacy concern can check the <Link href="/contact">Contact page</Link> for the site operator’s current contact option.</p>
          <h2>What Pixel Art Maker is not</h2>
          <p>Pixel Art Maker converts images into pixel art with palette and dithering controls. It is not a generative image model or a substitute for hand-authored pixel art. Background removal is an optional beta editor feature, not a standalone professional background-removal service. Preset names describe color palettes, not transformations that imitate a particular artist or studio.</p>
          <p>We aim to make the workflow understandable: controls should describe what they change, exports should say what they contain, and limitations should be visible rather than hidden.</p>
          <div className="mt-9 rounded-2xl border border-white/10 bg-charcoal-800 p-5">
            <h2 className="!mt-0">Try the editor</h2>
            <p className="!mb-4">Use a copy of an image you have permission to edit. The editor processes it in your browser; review the Privacy Policy for information about third-party services.</p>
            <Link href="/dashboard" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900 transition hover:brightness-110">Open Pixel Art Maker</Link>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
