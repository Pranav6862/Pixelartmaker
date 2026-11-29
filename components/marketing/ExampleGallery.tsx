"use client";

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { type PixelSettings, type PixelRender } from "@/lib/pixel-art";
import SceneErrorBoundary from "@/components/shared/SceneErrorBoundary";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

const RETRO_AVATAR: PixelSettings = { pixelSize: 10, colorCount: 4, palette: "Game Boy", dithering: "bayer" };

type Preview3D = ComponentType<{ rendered: PixelRender; pixelSize: number }>;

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

function Caption({ title, chip }: { title: string; chip: string }) {
  return (
    <figcaption className="flex items-center justify-between gap-3 px-4 py-3.5">
      <span className="text-sm font-semibold text-accent-ivory">{title}</span>
      <span className="rounded-md border border-white/8 bg-charcoal-900 px-2 py-1 font-mono text-[10px] text-muted-foreground">{chip}</span>
    </figcaption>
  );
}

/**
 * The one live demo: the photo converts in the browser with the editor's own
 * pipeline, deferred until the page is idle. If this device can't run it, the
 * card degrades to a calm note instead of a broken preview.
 */
function LivePair() {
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
        // Defer the heavy work so page interaction stays smooth after paint.
        await new Promise<void>((resolve) => {
          if (typeof window.requestIdleCallback === "function") {
            window.requestIdleCallback(() => resolve(), { timeout: 1500 });
          } else {
            window.setTimeout(resolve, 120);
          }
        });
        if (cancelled) return;
        // Loaded on demand so the landing page ships without the quantize pipeline.
        const { renderPixelArt } = await import("@/lib/pixel-art");
        const rendered = renderPixelArt(image, RETRO_AVATAR);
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
  }, []);

  return (
    <WindowFrame title="Photo to pixel art">
      <div className="grid grid-cols-2 gap-px bg-white/5">
        <div className="relative bg-charcoal-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imageRef}
            src={`${BASE}/examples/portrait.webp`}
            alt="Pet portrait photo before conversion"
            className="block h-64 w-full object-cover"
            loading="lazy"
            decoding="async"
          />
          <span className="absolute left-2 top-2 rounded-md bg-charcoal-900/80 px-2 py-1 text-[10px] font-medium text-muted-foreground backdrop-blur">Photo</span>
        </div>
        <div className="relative bg-charcoal-900">
          {failed ? (
            <div className="flex h-64 items-center justify-center px-4 text-center text-[11px] leading-relaxed text-muted-foreground">
              Live conversion isn&apos;t available on this device — the studio will walk you through it step by step.
            </div>
          ) : (
            <canvas ref={canvasRef} className="pixelated-canvas block h-64 w-full object-cover" aria-label="Pixel art result — Game Boy palette with Bayer dithering" />
          )}
          <span className="absolute left-2 top-2 rounded-md bg-accent-cyan/15 px-2 py-1 text-[10px] font-medium text-accent-cyan backdrop-blur">Pixel art</span>
        </div>
      </div>
      <Caption title="Retro avatar" chip="Game Boy palette" />
    </WindowFrame>
  );
}

function StaticShowcase() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${BASE}/examples/showcase-3d.png`}
      alt="3D-converted pixel art: a cabin at night rebuilt as chunky glowing cubes on a black grid"
      className="block h-64 w-full object-cover"
      loading="lazy"
      decoding="async"
    />
  );
}

/**
 * The finished piece: the showcase image turned into the editor's real,
 * rotatable 3D scene — loaded only when this card scrolls near, exported from
 * the shared pipeline, and torn down with the card. Until then (and if WebGL is
 * unavailable) the static image stands in.
 */
function Showcase() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<{ Preview: Preview3D; rendered: PixelRender } | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const image = host.querySelector("img");
    if (!image) return;
    let cancelled = false;
    let observer: IntersectionObserver | null = null;

    const start = async () => {
      try {
        if (typeof image.decode === "function") await image.decode();
        if (cancelled || !image.naturalWidth) return;
        const [lib, mod] = await Promise.all([
          import("@/lib/pixel-art"),
          import("@/components/editor/ThreePixelPreview"),
        ]);
        if (cancelled) return;
        // Aim for a grid of roughly 44 cells across; the 3D view auto-fits.
        const cell = Math.max(6, Math.round(image.naturalWidth / 44));
        const rendered = lib.renderPixelArt(image, {
          pixelSize: cell,
          colorCount: 16,
          palette: "Original",
          dithering: "off",
        });
        if (cancelled) return;
        setLive({ Preview: mod.default, rendered });
      } catch {
        // The static showcase image remains — never a broken panel.
      }
    };

    observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer?.disconnect();
      observer = null;
      void start();
    }, { rootMargin: "160px" });
    observer.observe(host);

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, []);

  return (
    <WindowFrame title="Finished piece" delay={0.15}>
      <div ref={hostRef} className="relative h-64 bg-black">
        {live ? (
          <SceneErrorBoundary fallback={<StaticShowcase />}>
            <live.Preview rendered={live.rendered} pixelSize={10} />
          </SceneErrorBoundary>
        ) : (
          <div>
            <StaticShowcase />
          </div>
        )}
      </div>
      <Caption title="Night cabin" chip={live ? "Interactive 3D" : "3D showcase"} />
    </WindowFrame>
  );
}

export default function ExampleGallery() {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <LivePair />
      <Showcase />
    </div>
  );
}
