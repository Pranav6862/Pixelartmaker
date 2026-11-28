"use client";

import { useEffect, useRef, useState } from "react";
import { renderPixelArt, type PixelSettings } from "@/lib/pixel-art";

interface Example {
  src: string;
  alt: string;
  caption: string;
  settings: PixelSettings;
}

const EXAMPLES: Example[] = [
  {
    src: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/examples/sample.png`,
    alt: "Sample artwork converted with a flat poster palette",
    caption: "Poster look",
    settings: { pixelSize: 6, colorCount: 12, palette: "Original", dithering: "off" },
  },
  {
    src: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/examples/portrait.webp`,
    alt: "Pet portrait converted with the Game Boy palette and Bayer dithering",
    caption: "Retro avatar",
    settings: { pixelSize: 10, colorCount: 4, palette: "Game Boy", dithering: "bayer" },
  },
  {
    src: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/examples/landscape.webp`,
    alt: "Landscape photo converted with the Cyberpunk palette and Floyd–Steinberg dithering",
    caption: "Neon scene",
    settings: { pixelSize: 12, colorCount: 7, palette: "Cyberpunk", dithering: "floyd-steinberg" },
  },
];

function ExampleCard({ example }: { example: Example }) {
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const image = imageRef.current;
    const canvas = canvasRef.current;
    if (!image || !canvas) return;

    const process = () => {
      try {
        const rendered = renderPixelArt(image, example.settings);
        canvas.width = rendered.width;
        canvas.height = rendered.height;
        const context = canvas.getContext("2d");
        if (!context) return;
        context.imageSmoothingEnabled = false;
        context.drawImage(rendered.preview, 0, 0);
      } catch {
        setFailed(true);
      }
    };

    if (image.complete && image.naturalWidth > 0) {
      process();
    } else {
      image.addEventListener("load", process, { once: true });
      image.addEventListener("error", () => setFailed(true), { once: true });
    }
    return () => image.removeEventListener("load", process);
  }, [example]);

  return (
    <figure className="overflow-hidden rounded-2xl border border-white/8 bg-charcoal-800/80">
      <div className="grid grid-cols-2 gap-px bg-white/5">
        <div className="relative bg-charcoal-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={imageRef} src={example.src} alt={example.alt} className="block h-40 w-full object-cover" loading="lazy" decoding="async" />
          <span className="absolute left-2 top-2 rounded-md bg-charcoal-900/80 px-2 py-1 text-[10px] font-medium text-muted-foreground backdrop-blur">Photo</span>
        </div>
        <div className="relative bg-charcoal-900">
          {failed ? (
            <div className="flex h-40 items-center justify-center text-[11px] text-muted-foreground">Preview unavailable</div>
          ) : (
            <canvas ref={canvasRef} className="pixelated-canvas block h-40 w-full object-cover" aria-label={`Pixel art result — ${example.caption}`} />
          )}
          <span className="absolute left-2 top-2 rounded-md bg-accent-cyan/15 px-2 py-1 text-[10px] font-medium text-accent-cyan backdrop-blur">Pixel art</span>
        </div>
      </div>
      <figcaption className="flex items-center justify-between gap-3 px-4 py-3.5">
        <span className="text-sm font-semibold text-accent-ivory">{example.caption}</span>
        <span className="rounded-md border border-white/8 bg-charcoal-900 px-2 py-1 font-mono text-[10px] text-muted-foreground">
          {example.settings.palette} · {example.settings.dithering === "off" ? "flat" : example.settings.dithering === "bayer" ? "pattern" : "smooth"}
        </span>
      </figcaption>
    </figure>
  );
}

/**
 * Every "pixel art" preview below is rendered on load by the same
 * `renderPixelArt` pipeline the editor uses — no pre-baked images.
 */
export default function ExampleGallery() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {EXAMPLES.map((example) => (
        <ExampleCard key={example.src} example={example} />
      ))}
    </div>
  );
}
