"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { ArrowRight, ChevronRight, Sparkles, Star } from "lucide-react";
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
const SHOWCASE_FILE = "examples/crystal-sword.png";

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
        alt="An ornate crystal sword with teal gems set along its blade"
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

const accentPixels = [
  { top: "8%", left: "6%", size: 8, color: "#3ba9a0", opacity: 0.5, duration: "17s", delay: "-3s" },
  { top: "18%", left: "2%", size: 6, color: "#8a5a44", opacity: 0.45, duration: "21s", delay: "-9s" },
  { top: "58%", left: "4%", size: 7, color: "#2ee6d6", opacity: 0.3, duration: "19s", delay: "-14s" },
  { top: "72%", right: "3%", size: 8, color: "#2c7a6d", opacity: 0.4, duration: "23s", delay: "-6s" },
  { top: "12%", right: "8%", size: 6, color: "#3ba9a0", opacity: 0.35, duration: "15s", delay: "-11s" },
];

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
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="hero-breathe-a absolute left-[6%] top-10 h-96 w-96 rounded-full bg-accent-cyan/12 blur-[120px]" />
        <div className="hero-breathe-b absolute right-[4%] top-40 h-96 w-96 rounded-full bg-emerald-400/9 blur-[130px]" />
        <div className="hero-breathe-c absolute left-[36%] top-[46%] h-80 w-80 rounded-full bg-[#f2b33d]/8 blur-[120px]" />
      </div>
      <div aria-hidden="true" className="hero-vignette pointer-events-none absolute inset-0 -z-10" />
      {accentPixels.map((pixel, index) => (
        <span
          key={index}
          aria-hidden="true"
          className="hero-drift pointer-events-none absolute -z-10 rounded-[2px]"
          style={{
            top: pixel.top,
            left: pixel.left,
            right: pixel.right,
            width: pixel.size,
            height: pixel.size,
            background: pixel.color,
            opacity: pixel.opacity,
            animationDuration: pixel.duration,
            animationDelay: pixel.delay,
          }}
        />
      ))}
      <HeroCursorLight />

      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
        <div className="pf-enter max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-charcoal-800/80 px-3.5 py-2 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            Premium pixel art engine
            <span aria-hidden="true">·</span>
            No signup required
            <ChevronRight size={13} className="text-muted-foreground/70" aria-hidden="true" />
          </div>

          <h1 className="font-display text-5xl font-semibold leading-[1.03] tracking-[-0.04em] text-accent-ivory sm:text-6xl lg:text-[4.6rem]">
            Transform images into{" "}
            <span className="bg-gradient-to-r from-[#2ee6d6] via-[#7ce86b] to-[#f2b33d] bg-clip-text text-transparent">
              stunning pixel art
            </span>
            .
          </h1>

          <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
            Intelligent quantization, authentic retro palettes, and advanced dithering.
            Export as PNG, SVG, or generate production-ready code — all in your browser.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/dashboard"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent-cyan px-6 text-sm font-semibold text-charcoal-900 shadow-[0_0_32px_rgba(46,230,214,0.25),inset_0_1px_0_rgba(255,255,255,0.35)] transition hover:brightness-110"
            >
              <Sparkles size={16} /> Start Forging <ArrowRight size={16} />
            </Link>
            <Link
              href="#examples"
              className="glass-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-accent-ivory"
            >
              <Star size={15} /> View Examples
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span>No sign-up. Runs locally in your browser. Free PNG, SVG and code export.</span>
          </div>
        </div>

        <div className="pf-enter-lg relative mx-auto w-full max-w-[480px]">
          <div aria-hidden="true" className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-accent-cyan/6 blur-3xl" />
          <HeroShowcase />
        </div>
      </div>
    </section>
  );
}
