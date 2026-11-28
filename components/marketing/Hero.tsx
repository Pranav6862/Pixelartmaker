"use client";

import { useState } from "react";
import { ArrowRight, ChevronRight, Sparkles, Star } from "lucide-react";
import Link from "next/link";

const TREE_IMAGES = [
  { id: "GAME BOY", file: "gameboy" },
  { id: "SNES", file: "snes" },
  { id: "CYBERPUNK", file: "cyberpunk" },
  { id: "GHIBLI", file: "ghibli" },
] as const;

// The hero centerpiece: the shared pixel-tree art as tiny palette-swap PNGs.
// Static images keep the landing page free of WebGL and download in
// milliseconds; the interactive 3D preview lives in the editor.
function HeroTree() {
  const [active, setActive] = useState(3); // GHIBLI, matching the design reference
  const palette = TREE_IMAGES[active];
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-b from-[#10161a] to-[#0b0f0e] shadow-soft sm:aspect-[5/5]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={palette.file}
        src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/tree/${palette.file}.png`}
        alt={`Pixel-art tree in the ${palette.id} palette`}
        className="pf-swap absolute inset-0 h-full w-full object-contain p-8 sm:p-10"
      />
      <div className="absolute inset-x-0 bottom-4 flex flex-wrap items-center justify-center gap-1.5 px-4">
        {TREE_IMAGES.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActive(index)}
            aria-pressed={index === active}
            className={`rounded-full border px-3 py-1.5 text-[10px] font-semibold tracking-wide transition ${index === active ? "border-accent-cyan/50 bg-accent-cyan/15 text-accent-cyan" : "border-white/10 bg-charcoal-900/70 text-muted-foreground hover:border-white/25 hover:text-accent-ivory"}`}
          >
            {item.id}
          </button>
        ))}
      </div>
    </div>
  );
}

const accentPixels = [
  { top: "8%", left: "6%", size: 8, color: "#3ba9a0", opacity: 0.5 },
  { top: "18%", left: "2%", size: 6, color: "#8a5a44", opacity: 0.45 },
  { top: "58%", left: "4%", size: 7, color: "#2ee6d6", opacity: 0.3 },
  { top: "72%", right: "3%", size: 8, color: "#2c7a6d", opacity: 0.4 },
  { top: "12%", right: "8%", size: 6, color: "#3ba9a0", opacity: 0.35 },
];

export default function Hero() {
  return (
    <section className="relative overflow-hidden px-4 pb-16 pt-28 sm:px-6 sm:pt-32 lg:pb-24">
      {/* Faint pixel-grid paper + scattered accent pixels, echoing the design reference. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-pixel-grid opacity-[0.5]"
        style={{ backgroundSize: "32px 32px" }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] overflow-hidden">
        <div className="absolute left-[8%] top-16 h-80 w-80 rounded-full bg-accent-cyan/[0.07] blur-[110px]" />
        <div className="absolute right-[6%] top-36 h-80 w-80 rounded-full bg-emerald-400/[0.06] blur-[120px]" />
      </div>
      {accentPixels.map((pixel, index) => (
        <span
          key={index}
          aria-hidden="true"
          className="pointer-events-none absolute -z-10 rounded-[2px]"
          style={{
            top: pixel.top,
            left: pixel.left,
            right: pixel.right,
            width: pixel.size,
            height: pixel.size,
            background: pixel.color,
            opacity: pixel.opacity,
          }}
        />
      ))}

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
            <span>No sign-up</span>
            <span aria-hidden="true" className="text-white/15">/</span>
            <span>Runs locally in your browser</span>
            <span aria-hidden="true" className="text-white/15">/</span>
            <span>Free PNG, SVG &amp; code export</span>
          </div>
        </div>

        <div className="pf-enter-lg relative mx-auto w-full max-w-[480px]">
          <div aria-hidden="true" className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-accent-cyan/[0.06] blur-3xl" />
          <HeroTree />
        </div>
      </div>
    </section>
  );
}
