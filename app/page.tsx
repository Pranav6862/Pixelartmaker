import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Download, LockKeyhole, Palette, SlidersHorizontal, Sparkles, WandSparkles } from "lucide-react";
import Navbar from "@/components/shared/Navbar";
import AuroraBackdrop from "@/components/shared/AuroraBackdrop";
import Footer from "@/components/shared/Footer";
import Hero from "@/components/marketing/Hero";
import AdSlot from "@/components/ads/AdSlot";
import ScrollAnimations from "@/components/shared/ScrollAnimations";
import ExampleGallery from "@/components/marketing/ExampleGallery";

export const metadata: Metadata = {
  title: "Image to Pixel Art Converter & 3D Pixel Art | Pixel Art Maker",
  description: "Convert images to pixel art free in your browser: pixel size, palettes, dithering, background removal, rotatable 3D, and PNG, SVG or code exports. No sign-up.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/" } : undefined,
};

const faqs = [
  {
    question: "Does Pixel Art Maker upload my image?",
    answer: "No. Pixel Art Maker reads the image in your browser and uses the browser canvas to make the preview and downloads. The current editor does not send image files to a Pixel Art Maker server.",
  },
  {
    question: "Which image formats can I use?",
    answer: "The editor accepts common browser-readable image files, including PNG, JPEG, WebP and GIF. An animated GIF is treated as a still image by the browser preview. Files are limited to 20 MB and very large images are scaled to a maximum 2048-pixel side for editing.",
  },
  {
    question: "What does the palette limit do?",
    answer: "With Original selected, Pixel Art Maker samples colors from the reduced image and builds a palette up to your chosen limit. Preset palettes map each pixel to a set of retro-inspired colors. Lower limits create a more restricted look.",
  },
  {
    question: "What is dithering?",
    answer: "Floyd–Steinberg dithering distributes color error to nearby pixels. It can suggest extra shades and smoother gradients when you use a small palette, but it also adds a patterned texture. Try it on and off for each image.",
  },
  {
    question: "What does the transparent PNG export do?",
    answer: "It preserves transparent pixels that already exist in your source image. It does not automatically remove a background from an opaque photo.",
  },
  {
    question: "Can I use the exported image in a commercial project?",
    answer: "Pixel Art Maker does not add a license to your output. You remain responsible for having the rights and permissions needed for the source image and for how you use the result.",
  },
];

const softwareSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Pixel Art Maker",
  applicationCategory: "MultimediaApplication",
  operatingSystem: "Any modern web browser",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  description: "A free browser-based pixel art toolkit: convert photos into pixel art, remove backgrounds, build rotatable 3D pixel art, and export PNG, SVG, palette sheets or code.",
  featureList: ["Pixel size control", "Palette reduction and preset retro palettes", "Floyd–Steinberg and Bayer dithering", "Side-by-side comparison", "Background removal (beta)", "Rotatable 3D pixel art with GLB, OBJ and STL downloads", "PNG, transparent PNG, palette sheet and SVG export", "Code export (CSS, HTML, JavaScript, SVG, Python/Pillow, p5.js)", "Client-side image processing"],
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: { "@type": "Answer", text: faq.answer },
  })),
};

const glanceRows: Array<[string, string]> = [
  ["What it does", "Converts photos, logos and screenshots into pixel art — and rotatable 3D — in your browser"],
  ["Price and account", "Free · no sign-up · every feature available without an account"],
  ["Privacy", "All processing runs on your device; images never leave it"],
  ["Input", "PNG, JPEG, WebP, GIF, BMP and AVIF · up to 20 MB · processed to a 2048-pixel side"],
  ["Pixel size", "Block size from 2 to 48 px, scaled to your image"],
  ["Palette", "Limit of 4–32 colors · Original, Game Boy, SNES-inspired, Cyberpunk, Warm, Pastel, Neon Sunset"],
  ["Dithering", "Off, Floyd–Steinberg or Bayer pattern"],
  ["Extras", "Background removal (beta) · rotatable 3D with PNG, GLB, OBJ and STL downloads"],
  ["Exports", "PNG, transparent PNG, four-palette sheet, SVG artwork, device share, and code (CSS, HTML, JavaScript, SVG, Python/Pillow, p5.js)"],
];

const features = [
  { icon: SlidersHorizontal, title: "Pixels, your way", text: "Set pixel size and a color limit, then adjust until the subject reads clearly at a glance." },
  { icon: Palette, title: "Useful retro palettes", text: "Try a sampled original palette, Game Boy greens, warm tones, pastels, neon sunsets or other curated color sets." },
  { icon: Sparkles, title: "Optional dithering", text: "Turn on Floyd–Steinberg error diffusion to bring texture and tonal variation to gradients." },
  { icon: WandSparkles, title: "A live, local preview", text: "See every adjustment in your browser. Your source image is not uploaded to Pixel Art Maker." },
  { icon: Download, title: "Take your art with you", text: "Download a PNG, a four-variant palette sheet, a pixel SVG, or code for common creative workflows." },
  { icon: LockKeyhole, title: "Privacy by design", text: "The editor works on-device, with no account required and no image-processing API call." },
];

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Pixel Art Maker",
  url: process.env.NEXT_PUBLIC_SITE_URL || undefined,
  logo: process.env.NEXT_PUBLIC_SITE_URL ? `${process.env.NEXT_PUBLIC_SITE_URL}/icon.svg` : undefined,
};

const webSiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Pixel Art Maker",
  url: process.env.NEXT_PUBLIC_SITE_URL || undefined,
};

export default function HomePage() {
  return (
    <>
      <Navbar />
      <AuroraBackdrop />
      <main>
        <ScrollAnimations>
        <Hero />

        <section id="at-a-glance" className="scroll-mt-24 px-4 pb-16 sm:px-6 lg:pb-20">
          <div className="mx-auto max-w-7xl">
            <div className="scroll-reveal max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-emerald">At a glance</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Everything the toolkit includes.</h2>
              <p className="mt-4 max-w-xl leading-7 text-muted-foreground">More than a converter: tune the grid and palette, remove backgrounds, spin the result in 3D, and export in the format your project needs.</p>
            </div>
            <div className="scroll-reveal mt-8 overflow-hidden rounded-2xl border border-white/5 bg-charcoal-800/45">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Pixel Art Maker features, settings and export formats</caption>
                <thead>
                  <tr className="border-b border-white/5 text-xs uppercase tracking-[0.15em] text-muted-foreground">
                    <th scope="col" className="px-5 py-3 font-semibold">What you get</th>
                    <th scope="col" className="px-5 py-3 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {glanceRows.map(([label, details]) => (
                    <tr key={label}>
                      <th scope="row" className="whitespace-nowrap px-5 py-3.5 align-top font-medium text-accent-ivory">{label}</th>
                      <td className="px-5 py-3.5 leading-6 text-muted-foreground">{details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="features" className="scroll-mt-24 border-y border-white/5 bg-charcoal-800/45 px-4 py-20 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="scroll-reveal max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-emerald">A focused creative tool</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Everything you need to find the right pixels.</h2>
              <p className="mt-4 max-w-xl leading-7 text-muted-foreground">Pixel Art Maker keeps the workflow deliberately simple: get a readable pixel grid, choose a color direction, compare it with the source and export the result.</p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, text }, index) => (
                <article key={title} className="scroll-reveal rounded-2xl border border-white/5 bg-charcoal-800 p-6 transition hover:-translate-y-0.5 hover:border-accent-cyan/25" data-reveal-delay={index * 80}>
                  <span className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><Icon size={19} /></span>
                  <h3 className="text-base font-semibold text-accent-ivory">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="examples" className="scroll-mt-24 px-4 py-20 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="scroll-reveal max-w-2xl">
              <h2 className="text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Real conversions, rendered live.</h2>
              <p className="mt-4 max-w-xl leading-7 text-muted-foreground">All three source/result pairs convert live in your browser with the same engine used by the editor. Each caption shows the exact palette, color count and dithering settings. Drop your own image into the studio to try more.</p>
            </div>
            <div className="scroll-reveal mt-10">
              <ExampleGallery />
            </div>
          </div>
        </section>

        <section id="privacy-overview" className="scroll-mt-24 border-y border-white/5 bg-charcoal-800/45 px-4 py-16 sm:px-6 lg:py-20">
          <div className="scroll-reveal mx-auto max-w-4xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-emerald">Privacy</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">How images and privacy work</h2>
            <p className="mt-4 leading-7 text-muted-foreground">The editor processes selected image pixels in your browser with the Canvas API and does not intentionally upload them to a Pixel Art Maker image-processing service. There is no account registration or cloud image library in the current editor. This does not mean that no information is processed: the hosting provider and, when enabled, Google advertising or analytics services may receive technical, browser, page-use or ad-interaction information. Any consent experience depends on the production provider configuration and applicable settings; the site does not use a homemade, sitewide advertising prompt.</p>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">Providers may process information under their own policies, and we may not see every detail. Read the full <Link href="/privacy" className="text-accent-cyan hover:underline">Privacy Policy</Link> for details about images, advertising, local storage, third-party providers and your choices.</p>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-24 px-4 py-20 sm:px-6 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.75fr_1.25fr]">
            <div className="scroll-reveal">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-orange">How it works</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">From photo to pixel art in three steps.</h2>
              <p className="mt-4 leading-7 text-muted-foreground">No account, complicated setup or upload queue. Open the editor, refine the image, and save the format that fits your project.</p>
              <Link href="/dashboard" className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900 transition hover:brightness-110">Try the editor <ArrowRight size={16} /></Link>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">New to pixel art? Start with the <Link href="/guides/photo-to-pixel-art" className="text-accent-cyan hover:underline">photo to pixel art guide</Link>, then refine your <Link href="/guides/pixel-art-color-palettes" className="text-accent-cyan hover:underline">palette</Link> and <Link href="/guides/floyd-steinberg-dithering" className="text-accent-cyan hover:underline">dithering</Link>. Exporting for a project? The <Link href="/guides/pixel-art-export-sizes" className="text-accent-cyan hover:underline">export sizes guide</Link> covers formats.</p>
            </div>
            <ol className="scroll-reveal scroll-clip space-y-3">
              {[
                ["01", "Choose an image", "Drop in a photo or illustration from your device. Pixel Art Maker processes it locally in your browser."],
                ["02", "Tune the pixel look", "Adjust pixel size, palette limit and palette preset. Use dithering when a gradient needs a little more texture."],
                ["03", "Compare and export", "Check the original against the result, then download a PNG, palette sheet, SVG or code snippet."],
              ].map(([number, title, text]) => (
                <li key={number} className="flex gap-4 rounded-2xl border border-white/8 bg-charcoal-800/70 p-5 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-white/15 sm:p-6">
                  <span className="h-fit rounded-lg border border-accent-cyan/25 bg-accent-cyan/10 px-2.5 py-1 font-mono text-xs text-accent-cyan">{number}</span>
                  <div><h3 className="font-semibold text-accent-ivory">{title}</h3><p className="mt-1.5 text-sm leading-6 text-muted-foreground">{text}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <AdSlot placement="home.mid" />

        <section className="px-4 py-20 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-4xl">
            <div className="scroll-reveal mb-9 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-emerald">Common questions</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">A few things to know.</h2>
            </div>
            <div className="space-y-2">
              {faqs.map((faq, index) => (
                <details key={faq.question} className="group scroll-reveal rounded-xl border border-white/5 bg-charcoal-800 px-5 py-4" data-reveal-delay={index * 60}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-accent-ivory marker:hidden">{faq.question}<span className="text-accent-cyan transition group-open:rotate-45">+</span></summary>
                  <p className="max-w-3xl pt-3 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 pb-20 sm:px-6">
          <div className="scroll-reveal mx-auto max-w-7xl overflow-hidden rounded-3xl border border-accent-cyan/20 bg-charcoal-800 px-6 py-12 text-center sm:px-10 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-cyan">Your next idea, in pixels</p>
            <h2 className="mx-auto mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Transform images into stunning pixel art</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground">Use the free editor to try a few settings and export the artwork you want to keep.</p>
            <Link href="/dashboard" className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900 transition hover:brightness-110">Start creating <ArrowRight size={16} /></Link>
          </div>
        </section>
        </ScrollAnimations>
      </main>
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
    </>
  );
}
