"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Check, ImagePlus, LockKeyhole, Sparkles } from "lucide-react";
import Link from "next/link";

const pixelRows = [
  "......................",
  "..........ssss........",
  "........ssssssss......",
  ".......ssssssssss.....",
  "..........ssss........",
  "......................",
  "......mmm.............",
  "....mmmmmmm...........",
  "...mmmmmmmmm.....tt...",
  "..mmmmmmmmmmm...tttt..",
  ".mmmmmmmmmmmmm.tttttt.",
  "mmmmmmmmmmmmmmmttttttt",
  "gggggggggggggggggggggg",
];
const pixelColors: Record<string, string> = {
  s: "#efbd73", m: "#408e82", t: "#294d46", g: "#223e36",
};

function PixelLandscape() {
  return (
    <svg viewBox="0 0 528 312" role="img" aria-label="Small pixel-art landscape sample" className="h-full w-full" shapeRendering="crispEdges">
      <rect width="528" height="312" fill="#15201e" />
      <rect y="0" width="528" height="190" fill="#263f40" />
      <rect x="70" y="70" width="24" height="24" fill="#73c9bd" />
      <rect x="94" y="46" width="24" height="48" fill="#73c9bd" />
      <rect x="118" y="22" width="48" height="72" fill="#73c9bd" />
      <rect x="166" y="46" width="24" height="48" fill="#73c9bd" />
      <rect x="190" y="70" width="24" height="24" fill="#73c9bd" />
      <rect x="0" y="172" width="528" height="140" fill="#3c7363" />
      <rect x="0" y="220" width="528" height="92" fill="#294e43" />
      <rect x="0" y="244" width="144" height="24" fill="#b68a5c" />
      <rect x="144" y="220" width="72" height="24" fill="#b68a5c" />
      <rect x="216" y="196" width="72" height="24" fill="#b68a5c" />
      <rect x="288" y="172" width="72" height="24" fill="#b68a5c" />
      <rect x="360" y="148" width="72" height="24" fill="#b68a5c" />
      <rect x="432" y="124" width="96" height="24" fill="#b68a5c" />
      <rect x="24" y="172" width="24" height="48" fill="#1e3d34" />
      <rect x="0" y="148" width="72" height="24" fill="#1e3d34" />
      <rect x="456" y="196" width="24" height="48" fill="#1e3d34" />
      <rect x="432" y="172" width="72" height="24" fill="#1e3d34" />
      <rect x="276" y="228" width="48" height="36" fill="#e6bd78" />
      <rect x="288" y="216" width="24" height="12" fill="#e6bd78" />
      <rect x="294" y="242" width="12" height="22" fill="#513e33" />
      <rect x="252" y="252" width="96" height="12" fill="#203d35" />
      {pixelRows.map((row, y) => row.split("").map((cell, x) => cell === "." ? null : (
        <rect key={`${x}-${y}`} x={x * 22 + 10} y={y * 20 + 8} width="18" height="17" fill={pixelColors[cell]} opacity="0.35" />
      )))}
    </svg>
  );
}

function SmoothLandscape() {
  return (
    <svg viewBox="0 0 528 312" role="img" aria-label="Illustrated landscape before pixelation" className="h-full w-full">
      <defs>
        <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#314f50" /><stop offset="1" stopColor="#b18d68" /></linearGradient>
        <linearGradient id="hill" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#5e9278" /><stop offset="1" stopColor="#1e463b" /></linearGradient>
      </defs>
      <rect width="528" height="312" fill="url(#sky)" />
      <circle cx="143" cy="86" r="39" fill="#f2cd85" />
      <path d="M0 184 C84 121 153 178 222 150 S354 112 528 177 V312 H0Z" fill="#477760" />
      <path d="M0 218 C122 158 202 205 293 178 S433 163 528 205 V312 H0Z" fill="url(#hill)" />
      <path d="M0 250 C108 234 162 256 230 232 S395 212 528 248 V312 H0Z" fill="#24483d" />
      <path d="M0 276 C98 264 169 283 250 264 S409 245 528 269" fill="none" stroke="#d6ad71" strokeWidth="11" />
      <rect x="305" y="194" width="57" height="52" rx="3" fill="#e7bd7e" />
      <path d="M294 197 L334 165 L375 197Z" fill="#59473b" />
      <rect x="328" y="218" width="13" height="28" fill="#654b3d" />
      <path d="M42 220V169 M29 190H55 M34 176L50 192" stroke="#203e34" strokeWidth="11" strokeLinecap="round" />
      <path d="M460 213V158 M445 184H475 M449 170L471 192" stroke="#203e34" strokeWidth="13" strokeLinecap="round" />
    </svg>
  );
}

export default function Hero() {
  const [pixelated, setPixelated] = useState(true);

  return (
    <section className="relative overflow-hidden px-4 pb-20 pt-28 sm:px-6 sm:pt-36 lg:pb-28">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[640px] overflow-hidden">
        <div className="absolute left-[12%] top-24 h-72 w-72 rounded-full bg-accent-cyan/10 blur-[110px]" />
        <div className="absolute right-[12%] top-40 h-72 w-72 rounded-full bg-accent-emerald/10 blur-[120px]" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[0.94fr_1.06fr] lg:gap-12">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-charcoal-800 px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <Sparkles size={14} className="text-accent-cyan" /> Free pixel-art maker · no account needed
          </div>
          <h1 className="text-5xl font-semibold leading-[1.04] tracking-[-0.055em] text-accent-ivory sm:text-6xl lg:text-7xl">
            Give your images a <span className="text-accent-cyan">pixel-perfect</span> second life.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
            Turn a photo into a crisp, retro-inspired image. Tune pixel size, palettes and dithering, compare the result, then export PNG, SVG or ready-to-use code.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/dashboard" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900 transition hover:brightness-110">
              <ImagePlus size={17} /> Open the free editor <ArrowRight size={16} />
            </Link>
            <Link href="#how-it-works" className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/10 bg-charcoal-800 px-5 text-sm font-semibold text-accent-ivory transition hover:border-white/20">
              See how it works
            </Link>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-accent-emerald" /> No sign-up</span>
            <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-accent-emerald" /> Local browser processing</span>
            <span className="inline-flex items-center gap-1.5"><LockKeyhole size={13} className="text-accent-emerald" /> Your image stays on your device</span>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.55, delay: 0.08 }} className="relative mx-auto w-full max-w-2xl">
          <div className="absolute -inset-8 -z-10 rounded-[2rem] bg-accent-cyan/5 blur-3xl" />
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-charcoal-800 p-2 shadow-soft sm:p-3">
            <div className="flex items-center justify-between gap-4 border-b border-white/5 px-2 pb-3 pt-1 sm:px-3">
              <div>
                <p className="text-xs font-semibold text-accent-ivory">A tiny before & after</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Illustrative sample · try your own image in the editor</p>
              </div>
              <div className="flex rounded-lg border border-white/5 bg-charcoal-900 p-1">
                <button type="button" onClick={() => setPixelated(false)} aria-pressed={!pixelated} className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition ${!pixelated ? "bg-charcoal-700 text-accent-ivory" : "text-muted-foreground hover:text-accent-ivory"}`}>Original</button>
                <button type="button" onClick={() => setPixelated(true)} aria-pressed={pixelated} className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition ${pixelated ? "bg-accent-cyan text-charcoal-900" : "text-muted-foreground hover:text-accent-ivory"}`}>Pixel art</button>
              </div>
            </div>
            <div className="relative mt-2 aspect-[1.7] overflow-hidden rounded-xl bg-charcoal-900">
              <div className="absolute inset-0 transition-opacity duration-300" style={{ opacity: pixelated ? 0 : 1 }}><SmoothLandscape /></div>
              <div className="absolute inset-0 transition-opacity duration-300" style={{ opacity: pixelated ? 1 : 0 }}><PixelLandscape /></div>
              <div className="absolute bottom-3 left-3 rounded-md border border-white/10 bg-charcoal-900/80 px-2.5 py-1.5 text-[10px] font-medium text-accent-ivory backdrop-blur">{pixelated ? "Pixel-art preview" : "Original illustration"}</div>
              <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-md border border-white/10 bg-charcoal-900/80 px-2 py-1.5 backdrop-blur" aria-hidden="true">
                {pixelRows.slice(-4).map((row, rowIndex) => <span key={rowIndex} className="grid grid-cols-4 gap-0.5">{row.slice(4, 8).split("").map((cell, cellIndex) => <i key={cellIndex} className="h-1.5 w-1.5" style={{ background: pixelColors[cell] || "#39443f" }} />)}</span>)}
              </div>
            </div>
          </div>
          <div className="absolute -bottom-5 -left-3 hidden rounded-xl border border-white/10 bg-charcoal-800 px-4 py-3 shadow-soft sm:block">
            <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Your file</p>
            <p className="mt-1 text-xs font-semibold text-accent-emerald">Stays on your device</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
