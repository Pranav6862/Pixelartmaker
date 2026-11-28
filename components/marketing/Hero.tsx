"use client";

import { useEffect, useState, type ComponentType } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ChevronRight, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import SceneErrorBoundary from "@/components/shared/SceneErrorBoundary";
import PixelTreeSvg from "./PixelTreeSvg";

// three.js only loads for the hero centerpiece; everything else renders instantly.
function TreeLoadingPanel() {
  return (
    <div className="aspect-[4/5] w-full animate-pulse rounded-[1.75rem] border border-white/10 bg-charcoal-800/60 sm:aspect-[5/5]" />
  );
}

// Mount the 3D centerpiece only once the browser is idle after first paint, so
// its bundle download and WebGL setup never compete with hydration and the
// initial render. The panel renders identically on server and client (keeping
// hydration exact) and holds the space until the scene arrives.
function IdleTree() {
  const [Tree, setTree] = useState<ComponentType | null>(null);
  useEffect(() => {
    let cancelled = false;
    const start = () => {
      void import("./PixelTreeHero").then((mod) => {
        if (!cancelled) setTree(() => mod.default);
      });
    };
    if (typeof window.requestIdleCallback === "function") {
      const idleId = window.requestIdleCallback(start, { timeout: 1500 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(idleId);
      };
    }
    const timerId = window.setTimeout(start, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, []);
  return Tree ? <Tree /> : <TreeLoadingPanel />;
}

function TreeFallbackPanel() {
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-b from-[#10161a] to-[#0b0f0e] shadow-soft sm:aspect-[5/5]">
      <div className="flex h-full w-full items-center justify-center p-8">
        <PixelTreeSvg paletteIndex={3} />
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
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-2xl">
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
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent-cyan px-6 text-sm font-semibold text-charcoal-900 shadow-[0_0_32px_rgba(46,230,214,0.25)] transition hover:brightness-110"
            >
              <Sparkles size={16} /> Start Forging <ArrowRight size={16} />
            </Link>
            <Link
              href="#examples"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/12 bg-charcoal-800/70 px-6 text-sm font-semibold text-accent-ivory transition hover:border-white/25"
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
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1 }}
          className="relative mx-auto w-full max-w-[480px]"
        >
          <div aria-hidden="true" className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-accent-cyan/[0.06] blur-3xl" />
          <SceneErrorBoundary fallback={<TreeFallbackPanel />}>
            <IdleTree />
          </SceneErrorBoundary>
        </motion.div>
      </div>
    </section>
  );
}
