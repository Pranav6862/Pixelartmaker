"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { FileImage, FileText } from "lucide-react";
import ImageWorkflows, { type ToolMode } from "@/components/tools/ImageWorkflows";
import PdfWorkspace from "@/components/tools/PdfWorkspace";
import AdSlot from "@/components/ads/AdSlot";

type Category = "images" | "pdf";
type ImageMode = ToolMode;
const categories: Category[] = ["images", "pdf"];

export default function ImageToolSwitcher({ initialMode = "compress", initialCategory = "images", initialPdfOperation = "images-to-pdf", initialTargetKB, initialFormat }: { initialMode?: ImageMode; initialCategory?: Category; initialPdfOperation?: "images-to-pdf" | "merge" | "split" | "to-images" | "compress"; initialTargetKB?: number; initialFormat?: "image/png" | "image/jpeg" | "image/webp" }) {
  const [category, setCategory] = useState<Category>(initialCategory);
  const tabs = useRef<Record<Category, HTMLButtonElement | null>>({ images: null, pdf: null });
  function select(next: Category, focus = false) {
    setCategory(next);
    if (focus) tabs.current[next]?.focus();
  }
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = categories.indexOf(category);
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const delta = event.key === "ArrowRight" ? 1 : -1;
      select(categories[(index + delta + categories.length) % categories.length], true);
    } else if (event.key === "Home") { event.preventDefault(); select("images", true); }
    else if (event.key === "End") { event.preventDefault(); select("pdf", true); }
  }
  const buttonClass = (active: boolean) => `glass-seg inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan sm:px-6 ${active ? "text-accent-ivory" : "text-muted-foreground hover:text-accent-ivory"}`;
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-24 sm:px-6 sm:pt-24">
        <div role="tablist" aria-label="Converter categories" className="glass-surface glass-deck mx-auto grid max-w-sm grid-cols-2 rounded-2xl p-2">
          <button ref={(node) => { tabs.current.images = node; }} type="button" role="tab" id="category-images-tab" aria-selected={category === "images"} aria-controls="category-images-panel" tabIndex={category === "images" ? 0 : -1} onClick={() => select("images")} onKeyDown={onKeyDown} className={buttonClass(category === "images")}><FileImage size={16}/><span>Images</span></button>
          <button ref={(node) => { tabs.current.pdf = node; }} type="button" role="tab" id="category-pdf-tab" aria-selected={category === "pdf"} aria-controls="category-pdf-panel" tabIndex={category === "pdf" ? 0 : -1} onClick={() => select("pdf")} onKeyDown={onKeyDown} className={buttonClass(category === "pdf")}><FileText size={16}/><span>PDF</span></button>
        </div>
      </div>
      <div role="tabpanel" id="category-images-panel" aria-labelledby="category-images-tab" hidden={category !== "images"}><ImageWorkflows initialMode={initialMode} headingLevel={category === "images" ? "h1" : "h2"} initialTargetKB={initialTargetKB} initialFormat={initialFormat}/></div>
      <div role="tabpanel" id="category-pdf-panel" aria-labelledby="category-pdf-tab" hidden={category !== "pdf"}><PdfWorkspace compact initialOperation={initialPdfOperation} headingLevel={category === "pdf" ? "h1" : "h2"}/></div>
      <AdSlot placement="tool.after-workspace" />
    </>
  );
}
