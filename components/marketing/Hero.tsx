"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { ArrowRight, ChevronRight, Eraser, FileImage, Scaling, Sparkles, Video } from "lucide-react";
import Link from "next/link";
import HeroCursorLight from "@/components/marketing/HeroCursorLight";
import type { PixelRender } from "@/lib/pixel-art";

// The hero centerpiece: an ornate crystal sword shown as the editor's
// rotatable 3D scene, gently rotating from the moment it loads. The
// subject sits on the card's own theme — no buttons, no chrome, just the
// object. The 3D code and pipeline lazy-load once the hero is on screen
// (never in the landing bundle); the scene pauses off-screen and on
// hidden tabs and is disposed with the card. Reduced motion keeps the
// static PNG.
const SHOWCASE_FILE = "examples/crystal-sword.webp";

type Preview3D = ComponentType<{ rendered: PixelRender; pixelSize: number; chrome?: boolean; texture?: HTMLImageElement | HTMLCanvasElement }>;

function HeroShowcase() {
  const [live, setLive] = useState<{ Preview: Preview3D; rendered: PixelRender; texture: HTMLImageElement } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

  useEffect(() => {
    const host = cardRef.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        io.disconnect();
        const start = () => {
          void (async () => {
            try {
              const [three, pix] = await Promise.all([
                import("@/components/editor/ThreePixelPreview"),
                import("@/lib/pixel-art"),
              ]);
              const image = new Image();
              image.src = `${base}/${SHOWCASE_FILE}`;
              await image.decode();
              const rendered = await pix.renderPixelArt(image, {
                pixelSize: Math.max(1, Math.round(Math.max(image.naturalWidth, image.naturalHeight) / 72)),
                palette: "Original",
                colorCount: 32,
                dithering: "off",
              });
              if (cancelled) return;
              setLive({ Preview: three.default, rendered, texture: image });
            } catch {
              // The static PNG stands in if anything fails.
            }
          })();
        };
        const w = window as Window & { requestIdleCallback?: (cb: () => void) => void };
        if (w.requestIdleCallback) w.requestIdleCallback(start);
        else w.setTimeout(start, 250);
      },
      { rootMargin: "160px" },
    );
    io.observe(host);
    return () => {
      cancelled = true;
      io.disconnect();
    };
  }, [base]);

  return (
    <div
      ref={cardRef}
      className="relative aspect-square w-full overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-b from-[#10161a] to-[#0b0f0e] shadow-soft"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${base}/${SHOWCASE_FILE}`}
        alt="Pixel art of an ornate crystal sword with teal gems set along its blade"
        width={1100}
        height={1091}
        fetchPriority="high"
        decoding="async"
        className={`absolute inset-0 h-full w-full object-contain p-8 sm:p-10 ${live ? "invisible" : ""}`}
      />
      {live ? (
        <div className="pf-swap absolute inset-0">
          <live.Preview rendered={live.rendered} pixelSize={8} chrome={false} texture={live.texture} />
        </div>
      ) : null}
    </div>
  );
}



export default function Hero() {
  return (
    <section className="relative overflow-hidden px-4 pb-16 pt-28 sm:px-6 sm:pt-32 lg:pb-24">
      {/* Faint pixel-grid paper + scattered accent pixels, echoing the design reference. */}
      <div aria-hidden="true" className="hero-aurora pointer-events-none absolute inset-0 -z-10" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-pixel-grid opacity-[0.7]"
        style={{
          backgroundSize: "32px 32px",
          maskImage: "radial-gradient(ellipse 95% 80% at 50% 28%, black 25%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse 95% 80% at 50% 28%, black 25%, transparent 80%)",
        }}
      />
      <div aria-hidden="true" className="hero-vignette pointer-events-none absolute inset-0 -z-10" />

      <HeroCursorLight />

      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
        <div className="pf-enter max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-charcoal-800/80 px-3.5 py-2 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            Free pixel-art editor
            <span aria-hidden="true">·</span>
            No account required
            <ChevronRight size={13} className="text-muted-foreground/70" aria-hidden="true" />
          </div>

          <h1 className="font-display text-5xl font-semibold leading-[1.03] tracking-[-0.04em] text-accent-ivory sm:text-6xl lg:text-[4.6rem]">
            Turn your images into{" "}
            <span className="bg-gradient-to-r from-[#2ee6d6] via-[#7ce86b] to-[#f2b33d] bg-clip-text text-transparent">
              pixel art and 3D.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
            Turn a photo into pixel art by tuning the grid, palette and dithering. Export PNG, SVG
            or code, or shape the result into a rotatable 3D model.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/pixel-art-editor"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent-cyan px-6 text-sm font-semibold text-charcoal-900 shadow-[0_0_32px_rgba(46,230,214,0.25),inset_0_1px_0_rgba(255,255,255,0.35)] transition hover:brightness-110"
            >
              <Sparkles size={16} /> Open pixel editor <ArrowRight size={16} />
            </Link>
            <a
              href="#image-tools"
              className="glass-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-accent-ivory"
            >
              All 14 tools <ArrowRight size={15} />
            </a>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span className="mr-1 text-xs font-medium text-muted-foreground">Popular</span>
            <Link href="/image-compressor" className="glass-btn inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-accent-ivory transition hover:text-accent-cyan"><FileImage size={14} aria-hidden="true" /> Image Compressor</Link>
            <Link href="/image-resizer" className="glass-btn inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-accent-ivory transition hover:text-accent-cyan"><Scaling size={14} aria-hidden="true" /> Image Resizer</Link>
            <Link href="/background-remover" className="glass-btn inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-accent-ivory transition hover:text-accent-cyan"><Eraser size={14} aria-hidden="true" /> Remove background</Link>
            <Link href="/video-compressor" className="glass-btn inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-accent-ivory transition hover:text-accent-cyan"><Video size={14} aria-hidden="true" /> Video Compressor</Link>
          </div>


          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/8 pt-4 text-xs text-muted-foreground">
            <span>Runs locally in your browser</span><span aria-hidden="true" className="text-white/20">·</span>
            <span>PNG, SVG and code exports</span><span aria-hidden="true" className="text-white/20">·</span>
            <span>Rotatable 3D preview</span>
          </div>
        </div>

        <div className="pf-enter-lg relative mx-auto w-full max-w-[480px]">
          <div aria-hidden="true" className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-accent-cyan/6 blur-3xl" />
          <HeroShowcase />
          <p className="mt-2.5 text-right text-[10px] leading-none text-muted-foreground/70">
            Sword artwork by{" "}
            <a
              href="https://www.cleanpng.com/png-fantasy-sword-with-gemstones-12x4dl/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-white/15 underline-offset-2 transition hover:text-accent-ivory hover:decoration-white/40"
            >
              Celie via CleanPNG
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
