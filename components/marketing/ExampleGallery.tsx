"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { type PixelSettings } from "@/lib/pixel-art";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

type LiveExample = {
  title: string;
  source: string;
  alt: string;
  sourceLabel: string;
  resultLabel: string;
  settings: PixelSettings;
  caption: string;
};

const LIVE_EXAMPLES: LiveExample[] = [
  {
    title: "Warm palette conversion",
    source: "examples/example-ginger-cat.webp",
    alt: "Ginger cat curled up before conversion",
    sourceLabel: "Source image",
    resultLabel: "Pixel Art Maker result",
    settings: { pixelSize: 6, colorCount: 16, palette: "Warm", dithering: "floyd-steinberg" },
    caption: "Warm palette · 16 colors · Floyd–Steinberg dithering",
  },
  {
    title: "SNES-inspired conversion",
    source: "examples/example-coastal-landscape.webp",
    alt: "Coastal landscape before conversion",
    sourceLabel: "Source image",
    resultLabel: "Pixel Art Maker result",
    settings: { pixelSize: 6, colorCount: 16, palette: "SNES-inspired", dithering: "bayer" },
    caption: "SNES-inspired palette · 16 colors · Bayer dithering",
  },
  {
    title: "Neon Sunset conversion",
    source: "examples/crystal-sword.webp",
    alt: "Fantasy crystal sword illustration before conversion",
    sourceLabel: "Source image",
    resultLabel: "Pixel Art Maker result",
    settings: { pixelSize: 6, colorCount: 16, palette: "Neon Sunset", dithering: "floyd-steinberg" },
    caption: "Neon Sunset palette · 16 colors · Floyd–Steinberg dithering",
  },
];

/** A slim title bar that makes each demo look like a small app window. */
function WindowFrame({ title, delay = 0, children }: { title: string; delay?: number; children: ReactNode }) {
  return (
    <figure
      className="scroll-clip overflow-hidden rounded-2xl border border-white/10 bg-charcoal-900 shadow-soft"
      style={delay ? { transitionDelay: `${delay}s` } : undefined}
    >
      <div className="flex items-center gap-2.5 border-b border-white/8 bg-charcoal-800/80 px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="h-2 w-2 rounded-full bg-white/15" />
        </span>
        <span className="text-[11px] font-medium tracking-wide text-muted-foreground">{title}</span>
      </div>
      {children}
    </figure>
  );
}

function LivePair({ example, delay = 0 }: { example: LiveExample; delay?: number }) {
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const image = imageRef.current;
    const canvas = canvasRef.current;
    if (!image || !canvas) return;
    let cancelled = false;

    const process = async () => {
      try {
        if (typeof image.decode === "function") await image.decode();
        if (cancelled || !image.naturalWidth) {
          if (!cancelled) setFailed(true);
          return;
        }
        // Defer conversion so the hero stays responsive while the page paints.
        await new Promise<void>((resolve) => {
          if (typeof window.requestIdleCallback === "function") {
            window.requestIdleCallback(() => resolve(), { timeout: 1500 });
          } else {
            window.setTimeout(resolve, 120);
          }
        });
        if (cancelled) return;
        const { renderPixelArt } = await import("@/lib/pixel-art");
        const rendered = renderPixelArt(image, example.settings);
        canvas.width = rendered.width;
        canvas.height = rendered.height;
        const context = canvas.getContext("2d");
        if (!context) {
          setFailed(true);
          return;
        }
        context.imageSmoothingEnabled = false;
        context.drawImage(rendered.preview, 0, 0);
      } catch {
        if (!cancelled) setFailed(true);
      }
    };

    if (image.complete && image.naturalWidth > 0) {
      void process();
    } else {
      image.addEventListener("load", () => void process(), { once: true });
      image.addEventListener("error", () => {
        if (!cancelled) setFailed(true);
      }, { once: true });
    }
    return () => {
      cancelled = true;
    };
  }, [example]);

  return (
    <WindowFrame title={example.title} delay={delay}>
      <div className="grid grid-cols-2 gap-px bg-white/5">
        <div className="relative min-w-0 bg-charcoal-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imageRef}
            src={`${BASE}/${example.source}`}
            alt={example.alt}
            width={700}
            height={420}
            className="block h-48 w-full object-cover sm:h-56 lg:h-64"
            loading="lazy"
            decoding="async"
          />
          <span className="absolute left-2 top-2 rounded-md bg-charcoal-900/80 px-2 py-1 text-[10px] font-medium text-muted-foreground backdrop-blur">{example.sourceLabel}</span>
        </div>
        <div className="relative min-w-0 bg-charcoal-900">
          {failed ? (
            <div className="flex h-48 items-center justify-center px-3 text-center text-[11px] leading-relaxed text-muted-foreground sm:h-56 lg:h-64">
              Live conversion isn&apos;t available on this device — open the studio to try it yourself.
            </div>
          ) : (
            <canvas ref={canvasRef} className="pixelated-canvas block h-48 w-full object-cover sm:h-56 lg:h-64" aria-label={`${example.resultLabel}: ${example.caption}`} />
          )}
          <span className="absolute left-2 top-2 rounded-md bg-accent-cyan/15 px-2 py-1 text-[10px] font-medium text-accent-cyan backdrop-blur">{example.resultLabel}</span>
        </div>
      </div>
      <figcaption className="px-4 py-3.5">
        <p className="text-sm font-semibold text-accent-ivory">{example.caption}</p>
        <p className="mt-1 text-xs text-muted-foreground">Rendered live in your browser with the same converter engine as the editor.</p>
      </figcaption>
    </WindowFrame>
  );
}

export default function ExampleGallery() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {LIVE_EXAMPLES.map((example, index) => (
        <LivePair key={example.title} example={example} delay={index * 0.12} />
      ))}
    </div>
  );
}
