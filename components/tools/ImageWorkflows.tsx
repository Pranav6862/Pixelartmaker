"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeftRight, Crop, Eraser, FileDown, Scaling, Sparkles } from "lucide-react";
import ImageCompressor from "@/components/tools/ImageCompressor";
import ImageResizer from "@/components/tools/ImageResizer";
import ImageCropper from "@/components/tools/ImageCropper";
import FaviconMaker from "@/components/tools/FaviconMaker";
import BackgroundRemover from "@/components/tools/BackgroundRemover";

export type ToolMode = "compress" | "resize" | "convert" | "crop" | "favicon" | "background";
type HeadingLevel = "h1" | "h2";
const modes: ToolMode[] = ["compress", "resize", "convert", "crop", "favicon", "background"];
const labels: Record<ToolMode, string> = { compress: "Compress", resize: "Resize", convert: "Convert", crop: "Crop & flip", favicon: "Favicon", background: "Background" };
const accessibleLabels: Record<ToolMode, string> = { ...labels, background: "Remove background" };

export default function ImageWorkflows({ initialMode = "compress", headingLevel = "h1" }: { initialMode?: ToolMode; headingLevel?: HeadingLevel }) {
  const [mode, setMode] = useState<ToolMode>(initialMode);
  const tabs = useRef<Record<ToolMode, HTMLButtonElement | null>>({ compress: null, resize: null, convert: null, crop: null, favicon: null, background: null });
  function selectTab(next: ToolMode, focus = false) { setMode(next); if (focus) tabs.current[next]?.focus(); }
  useEffect(() => {
    const syncTabToHash = () => {
      const target = modes.find((item) => window.location.hash === `#${item}-tab`);
      if (target) setMode(target);
    };
    syncTabToHash();
    window.addEventListener("hashchange", syncTabToHash);
    return () => window.removeEventListener("hashchange", syncTabToHash);
  }, []);

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = modes.indexOf(mode);
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); const step = event.key === "ArrowRight" ? 1 : -1; selectTab(modes[(index + step + modes.length) % modes.length], true); }
    else if (event.key === "Home") { event.preventDefault(); selectTab(modes[0], true); }
    else if (event.key === "End") { event.preventDefault(); selectTab(modes[modes.length - 1], true); }
  }
  const tabClass = (selected: boolean) => `flex min-h-12 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-center text-[11px] font-semibold leading-tight transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan sm:px-3 sm:text-xs lg:text-sm ${selected ? "bg-charcoal-700 text-accent-cyan shadow-sm" : "text-muted-foreground hover:bg-charcoal-800 hover:text-accent-ivory"}`;
  return <>
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-10"><div role="tablist" aria-label="Image tools" className="mx-auto grid max-w-5xl grid-cols-2 gap-1 rounded-xl border border-border bg-charcoal-900/60 p-1.5 sm:grid-cols-3 lg:grid-cols-6">
      {modes.map((item) => <button key={item} ref={node => { tabs.current[item] = node; }} type="button" role="tab" id={`${item}-tab`} aria-label={accessibleLabels[item]} aria-selected={mode === item} aria-controls={`${item}-panel`} tabIndex={mode === item ? 0 : -1} onClick={() => selectTab(item)} onKeyDown={onTabKeyDown} className={tabClass(mode === item)}>{item === "compress" ? <FileDown size={16}/> : item === "resize" ? <Scaling size={16}/> : item === "convert" ? <ArrowLeftRight size={16}/> : item === "crop" ? <Crop size={16}/> : item === "favicon" ? <Sparkles size={16}/> : <Eraser size={16}/>}<span>{labels[item]}</span></button>)}
    </div></div>
    <div role="tabpanel" id="compress-panel" aria-labelledby="compress-tab" hidden={mode !== "compress"}><ImageCompressor compact headingLevel={mode === "compress" ? headingLevel : "h2"} /></div>
    <div role="tabpanel" id="resize-panel" aria-labelledby="resize-tab" hidden={mode !== "resize"}><ImageResizer compact headingLevel={mode === "resize" ? headingLevel : "h2"} /></div>
    <div role="tabpanel" id="convert-panel" aria-labelledby="convert-tab" hidden={mode !== "convert"}><ImageCompressor compact variant="convert" headingLevel={mode === "convert" ? headingLevel : "h2"} /></div>
    <div role="tabpanel" id="crop-panel" aria-labelledby="crop-tab" hidden={mode !== "crop"}><ImageCropper headingLevel={mode === "crop" ? headingLevel : "h2"} /></div>
    <div role="tabpanel" id="favicon-panel" aria-labelledby="favicon-tab" hidden={mode !== "favicon"}><FaviconMaker headingLevel={mode === "favicon" ? headingLevel : "h2"} /></div>
    <div role="tabpanel" id="background-panel" aria-labelledby="background-tab" hidden={mode !== "background"}><BackgroundRemover headingLevel={mode === "background" ? headingLevel : "h2"} /></div>
  </>;
}
