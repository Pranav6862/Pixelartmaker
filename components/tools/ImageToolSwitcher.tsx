"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { FileImage, FileText, Film, QrCode } from "lucide-react";
import ImageWorkflows, { type ToolMode } from "@/components/tools/ImageWorkflows";
import PdfWorkspace from "@/components/tools/PdfWorkspace";
import QrCodeGenerator from "@/components/tools/QrCodeGenerator";
import VideoCompressor from "@/components/tools/VideoCompressor";
import AdSlot from "@/components/ads/AdSlot";

type Category = "images" | "pdf" | "qr" | "video";
type ImageMode = ToolMode;
const categories: Category[] = ["images", "pdf", "qr", "video"];
// Each category has a canonical route so switching tabs updates the URL and
// the page copy/metadata match the visible workspace.
const categoryRoutes: Record<Category, string> = { images: "/image-compressor", pdf: "/pdf-compressor", qr: "/qr-code-generator", video: "/video-compressor" };

// Spring physics for the glass pill, adapted from React Bits' GlassSurface
// (https://reactbits.dev) — the part of it we want: the soft Apple-style
// press/squash/settle feel, applied to our existing design. No WebGL.
type PillSpring = { value: number; speed: number; target: number };
const makePillSpring = (value: number): PillSpring => ({ value, speed: 0, target: value });
// Sub-stepped spring integration: returns true while still in motion.
const settlePillSpring = (s: PillSpring, stiffness: number, damping: number, dt: number) => {
  const steps = Math.max(1, Math.ceil(dt / 0.004));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    s.speed += (stiffness * (s.target - s.value) - damping * s.speed) * h;
    s.value += s.speed * h;
  }
  if (Math.abs(s.speed) > 0.002 || Math.abs(s.target - s.value) > 0.0004) return true;
  s.value = s.target;
  s.speed = 0;
  return false;
};

export default function ImageToolSwitcher({ initialMode = "compress", initialCategory = "images", initialPdfOperation = "images-to-pdf", initialTargetKB, initialFormat }: { initialMode?: ImageMode; initialCategory?: Category; initialPdfOperation?: "images-to-pdf" | "merge" | "split" | "to-images" | "compress"; initialTargetKB?: number; initialFormat?: "image/png" | "image/jpeg" | "image/webp" }) {
  const router = useRouter();
  const [category, setCategory] = useState<Category>(initialCategory);
  const tabs = useRef<Record<Category, HTMLButtonElement | null>>({ images: null, pdf: null, qr: null, video: null });
  const listRef = useRef<HTMLDivElement | null>(null);
  const squashRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState<{ x: number; w: number; ready: boolean }>({ x: 0, w: 0, ready: false });
  const pillSpring = useRef<PillSpring>(makePillSpring(1));
  const pillFeel = useRef({ stiffness: 305, damping: 13 });
  const pillFrame = useRef(0);
  const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Drives the pill's scale from the spring: squash on press, soft elastic
  // settle on arrival and release. Runs only while the spring is in motion.
  const runPillSpring = () => {
    if (pillFrame.current) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      const busy = settlePillSpring(pillSpring.current, pillFeel.current.stiffness, pillFeel.current.damping, dt);
      const node = squashRef.current;
      if (node) node.style.transform = `scale(${pillSpring.current.value.toFixed(4)})`;
      pillFrame.current = busy ? requestAnimationFrame(step) : 0;
    };
    pillFrame.current = requestAnimationFrame(step);
  };
  // The pill is placed instantly at the active tab before first paint (no
  // fade, no cross-page slide — nothing can flash), then settles in with the
  // spring. Category switches navigate to a new page, so each mount does this
  // cleanly and deterministically.
  useLayoutEffect(() => {
    const activeNode = tabs.current[category];
    if (!activeNode) return;
    setIndicator({ x: activeNode.offsetLeft, w: activeNode.offsetWidth, ready: true });
    if (!reducedMotion()) {
      pillSpring.current = { value: 0.9, speed: 0, target: 1 };
      pillFeel.current = { stiffness: 247, damping: 12.5 };
      runPillSpring();
    }
    return () => {
      if (pillFrame.current) cancelAnimationFrame(pillFrame.current);
      pillFrame.current = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);
  useEffect(() => {
    const onResize = () => {
      const node = tabs.current[category];
      if (node) setIndicator({ x: node.offsetLeft, w: node.offsetWidth, ready: true });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [category]);
  // Glass press feel: the pill squashes down while a tab is held, springs
  // back on release — same idea as GlassSurface's `interactive` behavior.
  const pressPill = () => {
    if (reducedMotion()) return;
    pillSpring.current.target = 0.955;
    pillFeel.current = { stiffness: 575, damping: 28 };
    runPillSpring();
  };
  const releasePill = () => {
    if (reducedMotion()) return;
    pillSpring.current.target = 1;
    pillFeel.current = { stiffness: 305, damping: 13 };
    runPillSpring();
  };
  function select(next: Category, focus = false) {
    setCategory(next);
    if (focus) tabs.current[next]?.focus();
    if (next !== category) router.push(categoryRoutes[next]);
  }
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = categories.indexOf(category);
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const delta = event.key === "ArrowRight" ? 1 : -1;
      select(categories[(index + delta + categories.length) % categories.length], true);
    } else if (event.key === "Home") { event.preventDefault(); select("images", true); }
    else if (event.key === "End") { event.preventDefault(); select(categories[categories.length - 1], true); }
  }
  const buttonClass = (active: boolean) => `glass-seg relative inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-[15px] font-medium whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan sm:gap-2 sm:px-6 ${active ? "text-accent-ivory" : "text-muted-foreground hover:text-accent-ivory"}`;
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-24 sm:px-6 sm:pt-24">
        <div ref={listRef} role="tablist" aria-label="Converter categories" onPointerDown={pressPill} onPointerUp={releasePill} onPointerLeave={releasePill} onPointerCancel={releasePill} className="glass-surface glass-deck seg-animated relative mx-auto grid max-w-xl grid-cols-4 rounded-2xl p-2">
          <div aria-hidden="true" className="glass-seg-indicator" style={{ transform: `translateX(${indicator.x}px)`, width: indicator.w, opacity: indicator.ready ? 1 : 0 }}>
            <div ref={squashRef} className="glass-seg-indicator-glass" />
          </div>
          <button ref={(node) => { tabs.current.images = node; }} type="button" role="tab" id="category-images-tab" aria-selected={category === "images"} aria-controls="category-images-panel" tabIndex={category === "images" ? 0 : -1} onClick={() => select("images")} onKeyDown={onKeyDown} className={buttonClass(category === "images")}><FileImage size={16}/><span>Images</span></button>
          <button ref={(node) => { tabs.current.pdf = node; }} type="button" role="tab" id="category-pdf-tab" aria-selected={category === "pdf"} aria-controls="category-pdf-panel" tabIndex={category === "pdf" ? 0 : -1} onClick={() => select("pdf")} onKeyDown={onKeyDown} className={buttonClass(category === "pdf")}><FileText size={16}/><span>PDF</span></button>
          <button ref={(node) => { tabs.current.qr = node; }} type="button" role="tab" id="category-qr-tab" aria-selected={category === "qr"} aria-controls="category-qr-panel" tabIndex={category === "qr" ? 0 : -1} onClick={() => select("qr")} onKeyDown={onKeyDown} className={buttonClass(category === "qr")}><QrCode size={16}/><span>QR code</span></button>
          <button ref={(node) => { tabs.current.video = node; }} type="button" role="tab" id="category-video-tab" aria-selected={category === "video"} aria-controls="category-video-panel" tabIndex={category === "video" ? 0 : -1} onClick={() => select("video")} onKeyDown={onKeyDown} className={buttonClass(category === "video")}><Film size={16}/><span>Video</span><span className="rounded-full border border-accent-orange/40 bg-accent-orange/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-accent-orange">Beta</span></button>
        </div>
      </div>
      <div role="tabpanel" id="category-images-panel" aria-labelledby="category-images-tab" hidden={category !== "images"}><ImageWorkflows initialMode={initialMode} headingLevel={category === "images" ? "h1" : "h2"} initialTargetKB={initialTargetKB} initialFormat={initialFormat}/></div>
      <div role="tabpanel" id="category-pdf-panel" aria-labelledby="category-pdf-tab" hidden={category !== "pdf"}><PdfWorkspace compact initialOperation={initialPdfOperation} headingLevel={category === "pdf" ? "h1" : "h2"}/></div>
      <div role="tabpanel" id="category-qr-panel" aria-labelledby="category-qr-tab" hidden={category !== "qr"}><QrCodeGenerator headingLevel={category === "qr" ? "h1" : "h2"} /></div>
      <div role="tabpanel" id="category-video-panel" aria-labelledby="category-video-tab" hidden={category !== "video"}><VideoCompressor headingLevel={category === "video" ? "h1" : "h2"} layout="panel" /></div>
      <AdSlot placement="tool.after-workspace" />
    </>
  );
}
