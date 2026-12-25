import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Box, Wand2 } from "lucide-react";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import BreadcrumbSchema from "@/components/shared/BreadcrumbSchema";

export const metadata: Metadata = {
  title: "Pixel Art Guides",
  description: "Practical, plain-language guides to converting photos, choosing pixel art palettes, using dithering and exporting artwork.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/guides" } : undefined,
};

const articles = [
  { href: "/guides/draw-animate-or-convert", category: "Getting started", title: "Draw, animate, or convert?", description: "Which pixel art approach fits your project — and what image conversion can and cannot do." },
  { href: "/guides/photo-to-pixel-art", category: "Getting started", title: "How to turn a photo into pixel art", description: "Choose a source image, tune pixel size, reduce colors and decide whether dithering helps." },
  { href: "/guides/pixel-art-color-palettes", category: "Color", title: "Choosing a color palette for pixel art", description: "Learn how limited palettes create hierarchy, contrast and a cohesive retro look." },
  { href: "/guides/floyd-steinberg-dithering", category: "Technique", title: "Floyd–Steinberg dithering, explained", description: "Understand error diffusion, when it can improve a gradient and when to leave it off." },
  { href: "/guides/pixel-art-export-sizes", category: "Exporting", title: "Pixel art export sizes and formats", description: "Compare PNG, transparent PNG, SVG, code and the four-palette comparison sheet." },
  { href: "/guides/fix-muddy-pixel-art", category: "Troubleshooting", title: "Fix muddy pixel art", description: "Why conversions lose clarity and the fix order that restores crisp, readable blocks." },
  { href: "/guides/image-to-3d-voxel-stl-glb", category: "3D exporting", title: "Convert an image to a 3D voxel model", description: "Turn a converted image into a rotatable block-style model and choose GLB, OBJ or STL for your next tool." },
  { href: "/guides/photo-to-minecraft-pixel-art-obj", category: "Game-art workflow", title: "Photo to Minecraft-style pixel art and OBJ", description: "Create a block-art reference and OBJ mesh, with clear notes on what the export does and does not generate." },
  { href: "/guides/image-to-css-pixel-art-generator", category: "Web exporting", title: "Image to CSS pixel art generator", description: "Create a CSS snippet for displaying a converted pixel-art image on the web." },
  { href: "/guides/photo-and-signature-size", category: "Files & forms", title: "Photo and signature size for online applications", description: "Common size rules for application forms, and a crop–compress–check workflow that avoids rejections." },
  { href: "/guides/compress-image-for-forms", category: "Files & forms", title: "How to compress an image for an online form", description: "Fit a photo into a form's KB limit with target-size compression — and fix the errors that block uploads." },
];

// The guides hub lists every article; telling search engines that is cheap and
// helps each guide inherit the hub's context.
const guidesItemList = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Pixel art guides",
  numberOfItems: articles.length,
  itemListElement: articles.map((article, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: article.title,
    url: process.env.NEXT_PUBLIC_SITE_URL ? `${process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}${article.href}` : article.href,
  })),
};

export default function GuidesIndexPage() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-emerald">Pixel Art Maker field notes</p>
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-accent-ivory sm:text-5xl">Practical notes for making better pixels.</h1>
              <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">Clear, hands-on explanations for image conversion, palette choices, dithering and exports. Each guide describes what the editor actually does and where its limits are.</p>
            </div>
            <Link href="/pixel-art-editor" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900">Open the editor <ArrowUpRight size={16} /></Link>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2">
            <Link href="/pixel-art-editor" className="group rounded-2xl border border-white/5 bg-charcoal-800 p-6 transition hover:-translate-y-0.5 hover:border-accent-cyan/30">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-emerald/10 text-accent-emerald"><Wand2 size={18} /></span>
              <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.17em] text-accent-emerald">Tool</p>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-accent-ivory group-hover:text-accent-cyan">Image to pixel art converter</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Convert a photo with pixel size, palettes and dithering, then export PNG, SVG or code.</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-cyan">Open the converter <ArrowUpRight size={14} /></span>
            </Link>
            <Link href="/3d-pixel-art" className="group rounded-2xl border border-white/5 bg-charcoal-800 p-6 transition hover:-translate-y-0.5 hover:border-accent-cyan/30">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-emerald/10 text-accent-emerald"><Box size={18} /></span>
              <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.17em] text-accent-emerald">Tool</p>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-accent-ivory group-hover:text-accent-cyan">3D pixel art maker</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Turn the conversion into a rotatable 3D form and export GLB, OBJ, STL or PNG.</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-cyan">Open the 3D maker <ArrowUpRight size={14} /></span>
            </Link>
            {articles.map((article) => (
              <Link key={article.href} href={article.href} className="group rounded-2xl border border-white/5 bg-charcoal-800 p-6 transition hover:-translate-y-0.5 hover:border-accent-cyan/30">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><BookOpen size={18} /></span>
                <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.17em] text-accent-emerald">{article.category}</p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-accent-ivory group-hover:text-accent-cyan">{article.title}</h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">{article.description}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-cyan">Read guide <ArrowUpRight size={14} /></span>
              </Link>
            ))}
          </div>
        </div>
      </main>
      <Footer />
      <BreadcrumbSchema items={[{ name: "Guides", url: "/guides" }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(guidesItemList) }} />
    </>
  );
}
