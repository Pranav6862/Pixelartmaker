"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeftRight, Crop, FileDown, Scaling, Sparkles } from "lucide-react";
import ImageCompressor from "@/components/tools/ImageCompressor";
import ImageResizer from "@/components/tools/ImageResizer";
import ImageCropper from "@/components/tools/ImageCropper";
import FaviconMaker from "@/components/tools/FaviconMaker";

type ToolMode = "compress" | "resize" | "convert" | "crop" | "favicon";
const modes: ToolMode[] = ["compress", "resize", "convert", "crop", "favicon"];
const labels: Record<ToolMode, string> = { compress: "Compress", resize: "Resize", convert: "Convert", crop: "Crop & flip", favicon: "Favicon" };

export default function ImageWorkflows({ initialMode = "compress" }: { initialMode?: ToolMode }) {
  const [mode, setMode] = useState<ToolMode>(initialMode);
  const tabs = useRef<Record<ToolMode, HTMLButtonElement | null>>({ compress: null, resize: null, convert: null, crop: null, favicon: null });
  function selectTab(next: ToolMode, focus = false) { setMode(next); if (focus) tabs.current[next]?.focus(); }
  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = modes.indexOf(mode);
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); const step = event.key === "ArrowRight" ? 1 : -1; selectTab(modes[(index + step + modes.length) % modes.length], true); }
    else if (event.key === "Home") { event.preventDefault(); selectTab(modes[0], true); }
    else if (event.key === "End") { event.preventDefault(); selectTab(modes[modes.length - 1], true); }
  }
  const tabClass = (selected: boolean) => `flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-colors duration-150 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan sm:min-h-12 sm:gap-2 sm:px-3 sm:text-sm ${selected ? "bg-accent-cyan text-charcoal-900 shadow-sm" : "text-muted-foreground hover:bg-charcoal-900 hover:text-accent-ivory"}`;
  return <>
    <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-16"><div role="tablist" aria-label="Image tools" className="mx-auto grid max-w-5xl grid-cols-6 gap-1.5 rounded-2xl border border-border bg-charcoal-800 p-1.5 shadow-soft sm:grid-cols-5">
      {modes.map((item, index) => <button key={item} ref={node => { tabs.current[item] = node; }} type="button" role="tab" id={`${item}-tab`} aria-selected={mode === item} aria-controls={`${item}-panel`} tabIndex={mode === item ? 0 : -1} onClick={() => selectTab(item)} onKeyDown={onTabKeyDown} className={`${tabClass(mode === item)} ${index < 3 ? "col-span-2" : "col-span-3"} sm:col-span-1`}>{item === "compress" ? <FileDown size={16}/> : item === "resize" ? <Scaling size={16}/> : item === "convert" ? <ArrowLeftRight size={16}/> : item === "crop" ? <Crop size={16}/> : <Sparkles size={16}/>}<span>{labels[item]}</span></button>)}
    </div></div>
    <div role="tabpanel" id="compress-panel" aria-labelledby="compress-tab" hidden={mode !== "compress"}><ImageCompressor compact /></div>
    <div role="tabpanel" id="resize-panel" aria-labelledby="resize-tab" hidden={mode !== "resize"}><ImageResizer compact /></div>
    <div role="tabpanel" id="convert-panel" aria-labelledby="convert-tab" hidden={mode !== "convert"}><ImageCompressor compact variant="convert" /></div>
    <div role="tabpanel" id="crop-panel" aria-labelledby="crop-tab" hidden={mode !== "crop"}><ImageCropper /></div>
    <div role="tabpanel" id="favicon-panel" aria-labelledby="favicon-tab" hidden={mode !== "favicon"}><FaviconMaker /></div>
  </>;
}
