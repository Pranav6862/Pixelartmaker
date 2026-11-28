import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Download, LockKeyhole, Palette, SlidersHorizontal, Sparkles, WandSparkles } from "lucide-react";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import Hero from "@/components/marketing/Hero";
import AdSlot from "@/components/ads/AdSlot";
import ScrollAnimations from "@/components/shared/ScrollAnimations";
import ExampleGallery from "@/components/marketing/ExampleGallery";

export const metadata: Metadata = {
  title: "Free Online Pixel Art Converter — Photo to Pixel Art, No Upload",
  description: "Convert a photo to pixel art online in your browser. Adjust pixel size, palette and dithering, compare the result, and export PNG, SVG or code. No upload, no sign-up.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/" } : undefined,
};

const faqs = [
  {
    question: "Does PixelForge upload my image?",
    answer: "No. PixelForge reads the image in your browser and uses the browser canvas to make the preview and downloads. The current editor does not send image files to a PixelForge server.",
  },
  {
    question: "Which image formats can I use?",
    answer: "The editor accepts common browser-readable image files, including PNG, JPEG, WebP and GIF. An animated GIF is treated as a still image by the browser preview. Files are limited to 20 MB and very large images are scaled to a maximum 2048-pixel side for editing.",
  },
  {
    question: "What does the palette limit do?",
    answer: "With Original selected, PixelForge samples colors from the reduced image and builds a palette up to your chosen limit. Preset palettes map each pixel to a set of retro-inspired colors. Lower limits create a more restricted look.",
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
    answer: "PixelForge does not add a license to your output. You remain responsible for having the rights and permissions needed for the source image and for how you use the result.",
  },
];

const softwareSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "PixelForge",
  applicationCategory: "MultimediaApplication",
  operatingSystem: "Any modern web browser",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  description: "A free browser-based tool for converting a photo into pixel art and exporting PNG, SVG and code.",
  featureList: ["Pixel size control", "Palette reduction", "Floyd–Steinberg dithering", "Side-by-side comparison", "PNG and SVG export", "Client-side image processing"],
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

const features = [
  { icon: SlidersHorizontal, title: "Pixels, your way", text: "Set pixel size and a color limit, then adjust until the subject reads clearly at a glance." },
  { icon: Palette, title: "Useful retro palettes", text: "Try a sampled original palette, Game Boy greens, warm tones, pastels or other curated color sets." },
  { icon: Sparkles, title: "Optional dithering", text: "Turn on Floyd–Steinberg error diffusion to bring texture and tonal variation to gradients." },
  { icon: WandSparkles, title: "A live, local preview", text: "See every adjustment in your browser. Your source image is not uploaded to PixelForge." },
  { icon: Download, title: "Take your art with you", text: "Download a PNG, a four-variant palette sheet, a pixel SVG, or code for common creative workflows." },
  { icon: LockKeyhole, title: "Privacy by design", text: "The editor works on-device, with no account required and no image-processing API call." },
];

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <ScrollAnimations>
        <Hero />

        <section id="features" className="scroll-mt-24 border-y border-white/5 bg-charcoal-800/45 px-4 py-20 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="scroll-reveal max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-emerald">A focused creative tool</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Everything you need to find the right pixels.</h2>
              <p className="mt-4 max-w-xl leading-7 text-muted-foreground">PixelForge keeps the workflow deliberately simple: get a readable pixel grid, choose a color direction, compare it with the source and export the result.</p>
            </div>
            <div className="scroll-reveal mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, text }) => (
                <article key={title} className="rounded-2xl border border-white/5 bg-charcoal-800 p-6 transition hover:-translate-y-0.5 hover:border-accent-cyan/25">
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
              <p className="mt-4 max-w-xl leading-7 text-muted-foreground">Every pixel-art preview below is generated in your browser by the same engine that powers the editor — palettes, dithering and all. Drop your own image into the studio to try more.</p>
            </div>
            <div className="scroll-reveal mt-10">
              <ExampleGallery />
            </div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-24 px-4 py-20 sm:px-6 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.75fr_1.25fr]">
            <div className="scroll-reveal">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-orange">How it works</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">From photo to pixel art in three steps.</h2>
              <p className="mt-4 leading-7 text-muted-foreground">No account, complicated setup or upload queue. Open the editor, refine the image, and save the format that fits your project.</p>
              <Link href="/dashboard" className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900 transition hover:brightness-110">Try the editor <ArrowRight size={16} /></Link>
            </div>
            <ol className="scroll-reveal space-y-3">
              {[
                ["01", "Choose an image", "Drop in a photo or illustration from your device. PixelForge processes it locally in your browser."],
                ["02", "Tune the pixel look", "Adjust pixel size, palette limit and palette preset. Use dithering when a gradient needs a little more texture."],
                ["03", "Compare and export", "Check the original against the result, then download a PNG, palette sheet, SVG or code snippet."],
              ].map(([number, title, text]) => (
                <li key={number} className="flex gap-4 rounded-2xl border border-white/5 bg-charcoal-800 p-5 sm:p-6">
                  <span className="font-mono text-sm text-accent-cyan">{number}</span>
                  <div><h3 className="font-semibold text-accent-ivory">{title}</h3><p className="mt-1.5 text-sm leading-6 text-muted-foreground">{text}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <AdSlot placement="landing" />

        <section className="border-y border-white/5 bg-charcoal-800/45 px-4 py-20 sm:px-6 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="scroll-reveal">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-cyan">A practical starting point</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-accent-ivory">How to turn a photo into pixel art that still reads.</h2>
              <p className="mt-5 leading-7 text-muted-foreground">Good pixel art is more than a small image enlarged. The pixel grid decides which details survive, and the palette decides where the eye goes. Begin with a clear subject and a simple composition; then reduce the detail until the important silhouette is easy to recognize.</p>
              <p className="mt-4 leading-7 text-muted-foreground">In PixelForge, a smaller pixel-size value keeps more detail, while a larger value creates broader blocks. A lower palette limit can make colors feel intentional, but too few colors may flatten a face or a shaded object. Dithering can help bridge tonal steps, especially in skies and soft shadows, although it may look noisy on clean, graphic artwork.</p>
              <p className="mt-4 leading-7 text-muted-foreground">There is no single correct setting for every source. Compare the result with the original, check it at the size where you plan to use it, and export a few variations before settling on a final version.</p>
              <Link href="/guides/photo-to-pixel-art" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-accent-cyan hover:underline">Read the full photo-to-pixel-art guide <ArrowRight size={15} /></Link>
              <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
                <Link href="/guides/pixel-art-color-palettes" className="hover:text-accent-cyan hover:underline">Color palettes</Link>
                <Link href="/guides/floyd-steinberg-dithering" className="hover:text-accent-cyan hover:underline">Dithering</Link>
                <Link href="/guides/pixel-art-export-sizes" className="hover:text-accent-cyan hover:underline">Export sizes</Link>
                <Link href="/guides" className="hover:text-accent-cyan hover:underline">All guides</Link>
              </div>
            </div>
            <div className="scroll-reveal rounded-2xl border border-white/5 bg-charcoal-800 p-6 sm:p-8">
              <h3 className="text-lg font-semibold text-accent-ivory">Quick settings guide</h3>
              <ul className="mt-5 space-y-4">
                {[
                  ["Start around 6–12 px", "A moderate grid often keeps the subject recognizable. Increase it for a chunkier sprite."],
                  ["Use fewer colors with care", "Try 8–16 colors first, then compare a smaller palette for a stronger retro feel."],
                  ["Toggle dithering, don’t assume", "It can help gradients, but clean shapes and small icons may look better without it."],
                  ["Check transparent edges", "Transparent PNG preserves existing alpha; it does not remove a solid background."],
                ].map(([title, text]) => <li key={title} className="flex gap-3"><Check size={17} className="mt-0.5 shrink-0 text-accent-emerald" /><div><h4 className="text-sm font-medium text-accent-ivory">{title}</h4><p className="mt-1 text-sm leading-6 text-muted-foreground">{text}</p></div></li>)}
              </ul>
            </div>
          </div>
        </section>

        <section className="px-4 py-20 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-4xl">
            <div className="scroll-reveal mb-9 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-emerald">Common questions</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">A few things to know.</h2>
            </div>
            <div className="space-y-2">
              {faqs.map((faq) => (
                <details key={faq.question} className="group rounded-xl border border-white/5 bg-charcoal-800 px-5 py-4">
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
    </>
  );
}
