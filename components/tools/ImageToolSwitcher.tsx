"use client";

import { useRef, useState, type KeyboardEvent } from "react";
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

export default function ImageToolSwitcher({ initialMode = "compress", initialCategory = "images", initialPdfOperation = "images-to-pdf", initialTargetKB, initialFormat }: { initialMode?: ImageMode; initialCategory?: Category; initialPdfOperation?: "images-to-pdf" | "merge" | "split" | "to-images" | "compress"; initialTargetKB?: number; initialFormat?: "image/png" | "image/jpeg" | "image/webp" }) {
  const router = useRouter();
  const [category, setCategory] = useState<Category>(initialCategory);
  const tabs = useRef<Record<Category, HTMLButtonElement | null>>({ images: null, pdf: null, qr: null, video: null });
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
  const buttonClass = (active: boolean) => `glass-seg inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl px-3 text-[15px] font-medium whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan sm:gap-2 sm:px-6 ${active ? "text-accent-ivory" : "text-muted-foreground hover:text-accent-ivory"}`;
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-24 sm:px-6 sm:pt-24">
        <div role="tablist" aria-label="Converter categories" className="glass-surface glass-deck mx-auto grid max-w-xl grid-cols-4 rounded-2xl p-2">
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
