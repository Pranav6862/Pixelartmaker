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
// Module-level memory of the last active tab: category switches navigate to a
// new route (the component remounts), so this lets the glass pill slide from
// the previous tab instead of appearing from nowhere.
let previousCategory: Category | null = null;

export default function ImageToolSwitcher({ initialMode = "compress", initialCategory = "images", initialPdfOperation = "images-to-pdf", initialTargetKB, initialFormat }: { initialMode?: ImageMode; initialCategory?: Category; initialPdfOperation?: "images-to-pdf" | "merge" | "split" | "to-images" | "compress"; initialTargetKB?: number; initialFormat?: "image/png" | "image/jpeg" | "image/webp" }) {
  const router = useRouter();
  const [category, setCategory] = useState<Category>(initialCategory);
  const tabs = useRef<Record<Category, HTMLButtonElement | null>>({ images: null, pdf: null, qr: null, video: null });
  const listRef = useRef<HTMLDivElement | null>(null);
  const squashRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState<{ x: number; w: number; ready: boolean }>({ x: 0, w: 0, ready: false });
  const prevIndicatorX = useRef<number | null>(null);
  // Position the glass pill: slide in from the previous tab when there is one,
  // otherwise snap to the active tab. Runs after layout so measurements are real.
  useLayoutEffect(() => {
    const activeNode = tabs.current[category];
    if (!activeNode) return;
    const fromNode = previousCategory && previousCategory !== category ? tabs.current[previousCategory] : null;
    if (fromNode) {
      setIndicator({ x: fromNode.offsetLeft, w: fromNode.offsetWidth, ready: true });
      const frame = requestAnimationFrame(() => {
        setIndicator({ x: activeNode.offsetLeft, w: activeNode.offsetWidth, ready: true });
      });
      previousCategory = category;
      return () => cancelAnimationFrame(frame);
    }
    setIndicator({ x: activeNode.offsetLeft, w: activeNode.offsetWidth, ready: true });
    previousCategory = category;
  }, [category]);
  useEffect(() => {
    const onResize = () => {
      const node = tabs.current[category];
      if (node) setIndicator({ x: node.offsetLeft, w: node.offsetWidth, ready: true });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [category]);
  // Apple-style squash: the pill stretches slightly while travelling, then settles.
  useEffect(() => {
    if (!indicator.ready) return;
    const node = squashRef.current;
    const before = prevIndicatorX.current;
    prevIndicatorX.current = indicator.x;
    if (!node || before === null || before === indicator.x) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stretch = Math.min(1.12, 1.05 + Math.abs(indicator.x - before) / 600);
    node.animate(
      [
        { transform: "scale(1, 1)" },
        { transform: `scale(${stretch.toFixed(3)}, 0.94)`, offset: 0.4 },
        { transform: "scale(1, 1)" },
      ],
      { duration: 460, easing: "cubic-bezier(0.32, 0.72, 0, 1)" },
    );
  }, [indicator]);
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
        <div ref={listRef} role="tablist" aria-label="Converter categories" className="glass-surface glass-deck seg-animated relative mx-auto grid max-w-xl grid-cols-4 rounded-2xl p-2">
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
