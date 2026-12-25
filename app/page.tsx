import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Box, Video, Crop, Download, Eraser, FileImage, FileText, LockKeyhole, Maximize2, Minimize2, Palette, QrCode, RefreshCw, Smartphone, SlidersHorizontal, Sparkles, Stamp, Star, Target, WandSparkles } from "lucide-react";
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
  ["Extras", "Background removal (beta) · text watermarks · watermark remover · QR code generator · rotatable 3D with PNG, GLB, OBJ and STL downloads"],
  ["Image & PDF tools", "Compress, resize, convert, crop, watermark and favicon tools · target-size presets (50–500KB) · HEIC to JPG · PDF tools — all in-browser"],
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

const toolCards = [
  { href: "/image-compressor", icon: Minimize2, title: "Image Compressor", text: "Shrink JPG, PNG or WebP with a quality slider or an exact size target." },
  { href: "/compress-image-to-100kb", icon: Target, title: "Compress to 100 KB", text: "Exact-limit pages for 50, 100, 200 and 500 KB — built for forms." },
  { href: "/image-resizer", icon: Maximize2, title: "Image Resizer", text: "Scale by percentage or exact pixels, batched, with an optional KB cap." },
  { href: "/photo-signature-resizer", icon: FileImage, title: "Photo & Signature Resizer", text: "Exam-form presets, white padding and photo.jpg / signature.jpg names." },
  { href: "/image-converter", icon: RefreshCw, title: "Image Converter", text: "Convert between JPG, PNG, WebP, AVIF, GIF and BMP, several at once." },
  { href: "/heic-to-jpg", icon: Smartphone, title: "HEIC to JPG", text: "Turn iPhone HEIC photos into JPGs every form and printer accepts." },
  { href: "/image-cropper", icon: Crop, title: "Image Cropper", text: "Set exact crop bounds, rotate and flip before you export." },
  { href: "/image-watermark", icon: Stamp, title: "Watermark Studio", text: "Add a text watermark or brush one away — one workspace, both modes." },
  { href: "/background-remover", icon: Eraser, title: "Background Remover", text: "Erase backgrounds on-device and download a transparent PNG." },
  { href: "/favicon-maker", icon: Star, title: "Favicon Maker", text: "Turn a logo into a ready-to-use favicon set for your website." },
  { href: "/3d-pixel-art", icon: Box, title: "3D Pixel Art", text: "Turn a sprite into a rotatable model and download GLB, OBJ or STL." },
  { href: "/qr-code-generator", icon: QrCode, title: "QR Code Generator", text: "Create QR codes for links and text, styled and ready to download." },
  { href: "/video-compressor", icon: Video, title: "Video Compressor", text: "Compress MP4, MOV and WebM to a size you choose, in the browser." },
  { href: "/pdf-compressor", icon: FileText, title: "PDF Compressor", text: "Shrink PDF files right in your browser — nothing gets uploaded." },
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

        <section id="image-tools" className="scroll-mt-24 px-4 pb-20 pt-4 sm:px-6 lg:pb-24 lg:pt-6">
          <div className="mx-auto max-w-7xl">
            <div className="scroll-reveal max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-emerald">Every tool on this site</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Pick the job you have.</h2>
              <p className="mt-4 max-w-xl leading-7 text-muted-foreground">Fourteen tools, all running in your browser: no accounts, no uploads, no waiting. Same privacy for the editor, the 3D view and every image or video chore.</p>
            </div>
            <div className="scroll-reveal mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {toolCards.map(({ href, icon: Icon, title, text }) => (
                <Link key={href} href={href} className="glass-surface group rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:border-accent-cyan/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><Icon size={18} aria-hidden="true" /></span>
                  <h3 className="mt-3 text-sm font-semibold text-accent-ivory">{title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{text}</p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-accent-cyan">Open tool <ArrowRight size={13} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" /></span>
                </Link>
              ))}
            </div>
            <p className="scroll-reveal mt-6 text-sm leading-6 text-muted-foreground">Prefer to learn first? The <Link href="/guides" className="text-accent-cyan hover:underline">guides</Link> cover compression for forms, photo and signature sizes, dithering, export formats and more.</p>
          </div>
        </section>


        <section id="at-a-glance" className="scroll-mt-24 px-4 pb-20 sm:px-6 lg:pb-24">
          <div className="mx-auto max-w-7xl">
            <div className="scroll-reveal max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-emerald">At a glance</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Everything the toolkit includes.</h2>
              <p className="mt-4 max-w-xl leading-7 text-muted-foreground">More than a converter: tune the grid and palette, remove backgrounds, spin the result in 3D, and export in the format your project needs.</p>
            </div>
            <div className="scroll-reveal glass-surface mt-8 overflow-hidden rounded-2xl">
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
                <article key={title} className="scroll-reveal glass-surface group rounded-2xl p-6 transition duration-300 hover:-translate-y-1 hover:border-accent-cyan/35 hover:shadow-[0_20px_50px_rgba(0,0,0,0.28),0_0_0_1px_rgba(56,199,213,0.12)]" data-reveal-delay={index * 80}>
                  <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-accent-cyan/20 to-accent-emerald/15 text-accent-cyan shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition duration-300 group-hover:scale-105"><Icon size={19} /></span>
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

        <section id="how-it-works" className="scroll-mt-24 px-4 py-20 sm:px-6 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.75fr_1.25fr]">
            <div className="scroll-reveal">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-orange">How it works</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">From photo to pixel art in three steps.</h2>
              <p className="mt-4 leading-7 text-muted-foreground">No account, complicated setup or upload queue. Open the editor, refine the image, and save the format that fits your project.</p>
              <Link href="/pixel-art-editor" className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900 transition hover:brightness-110">Try the editor <ArrowRight size={16} /></Link>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">New to pixel art? Start with the <Link href="/guides/photo-to-pixel-art" className="text-accent-cyan hover:underline">photo to pixel art guide</Link>, then refine your <Link href="/guides/pixel-art-color-palettes" className="text-accent-cyan hover:underline">palette</Link> and <Link href="/guides/floyd-steinberg-dithering" className="text-accent-cyan hover:underline">dithering</Link>. Exporting for a project? The <Link href="/guides/pixel-art-export-sizes" className="text-accent-cyan hover:underline">export sizes guide</Link> covers formats.</p>
            </div>
            <ol className="scroll-reveal scroll-clip space-y-3">
              {[
                ["01", "Choose an image", "Drop in a photo or illustration from your device. Pixel Art Maker processes it locally in your browser."],
                ["02", "Tune the pixel look", "Adjust pixel size, palette limit and palette preset. Use dithering when a gradient needs a little more texture."],
                ["03", "Compare and export", "Check the original against the result, then download a PNG, palette sheet, SVG or code snippet."],
              ].map(([number, title, text]) => (
                <li key={number} className="glass-surface flex gap-4 rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:border-accent-cyan/25 sm:p-6">
                  <span className="h-fit rounded-lg border border-accent-cyan/30 bg-gradient-to-br from-accent-cyan/15 to-accent-emerald/10 px-2.5 py-1 font-mono text-xs font-semibold text-accent-cyan">{number}</span>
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
                <details key={faq.question} className="group scroll-reveal glass-surface rounded-xl px-5 py-4 transition hover:border-accent-cyan/25" data-reveal-delay={index * 60}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-accent-ivory marker:hidden">{faq.question}<span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-cyan/10 text-accent-cyan transition duration-200 group-open:rotate-45">+</span></summary>
                  <p className="max-w-3xl pt-3 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 pb-20 sm:px-6 lg:pb-24">
          <div className="scroll-reveal glass-surface relative mx-auto max-w-7xl overflow-hidden rounded-3xl border-accent-cyan/25 px-6 py-12 text-center sm:px-10 sm:py-16">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_50%_0%,rgba(56,199,213,0.14),transparent_65%),radial-gradient(50%_60%_at_80%_100%,rgba(64,195,148,0.09),transparent_65%)]" />
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-cyan">Your next idea, in pixels</p>
            <h2 className="mx-auto mt-3 max-w-2xl font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Transform images into stunning pixel art</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground">Use the free editor to try a few settings and export the artwork you want to keep.</p>
            <Link href="/pixel-art-editor" className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent-cyan px-6 text-sm font-semibold text-charcoal-900 shadow-[0_0_28px_rgba(46,230,214,0.22),inset_0_1px_0_rgba(255,255,255,0.35)] transition hover:-translate-y-0.5 hover:brightness-110">Start creating <ArrowRight size={16} /></Link>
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
