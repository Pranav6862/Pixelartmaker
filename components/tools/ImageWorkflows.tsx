"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowLeftRight, Crop, Eraser, FileDown, Scaling, Sparkles, Stamp } from "lucide-react";
import ImageCompressor from "@/components/tools/ImageCompressor";
import ImageResizer from "@/components/tools/ImageResizer";
import ImageCropper from "@/components/tools/ImageCropper";
import FaviconMaker from "@/components/tools/FaviconMaker";
import WatermarkStudio from "@/components/tools/WatermarkStudio";
import BackgroundRemover from "@/components/tools/BackgroundRemover";

export type ToolMode = "compress" | "resize" | "convert" | "crop" | "watermark" | "favicon" | "background";
type HeadingLevel = "h1" | "h2";

const modes: { id: ToolMode; label: string; href: string; icon: typeof FileDown }[] = [
  { id: "compress", label: "Image compressor", href: "/image-compressor", icon: FileDown },
  { id: "resize", label: "Image resizer", href: "/image-resizer", icon: Scaling },
  { id: "convert", label: "Image converter", href: "/image-converter", icon: ArrowLeftRight },
  { id: "crop", label: "Image cropper", href: "/image-cropper", icon: Crop },
  { id: "watermark", label: "Watermark", href: "/image-watermark", icon: Stamp },
  { id: "favicon", label: "Favicon maker", href: "/favicon-maker", icon: Sparkles },
  { id: "background", label: "Remove background", href: "/background-remover", icon: Eraser },
];

export default function ImageWorkflows({ initialMode = "compress", headingLevel = "h1", initialTargetKB, initialFormat }: { initialMode?: ToolMode; headingLevel?: HeadingLevel; initialTargetKB?: number; initialFormat?: "image/png" | "image/jpeg" | "image/webp" }) {
  const pathname = usePathname();
  const [mode, setMode] = useState<ToolMode>(initialMode);

  useEffect(() => {
    const syncMode = () => {
      const hashMode = modes.find((item) => window.location.hash === `#${item.id}-tab`)?.id;
      const routeMode = modes.find((item) => item.href === pathname)?.id;
      setMode(hashMode ?? routeMode ?? initialMode);
    };
    syncMode();
    window.addEventListener("hashchange", syncMode);
    return () => window.removeEventListener("hashchange", syncMode);
  }, [initialMode, pathname]);

  const tabClass = (selected: boolean) => `glass-seg flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-center text-xs font-medium leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan sm:px-3.5 sm:text-sm lg:whitespace-nowrap ${selected ? "text-accent-ivory" : "text-muted-foreground hover:text-accent-ivory"}`;
  return <>
    <nav aria-label="Image tools" className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-7">
      <ul className="glass-surface glass-deck mx-auto grid max-w-7xl grid-cols-2 gap-1.5 rounded-2xl p-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {modes.map(({ id, label, href, icon: Icon }) => (
          <li key={id}>
            <Link id={`${id}-tab`} href={href} onClick={() => setMode(id)} aria-current={mode === id ? "page" : undefined} className={tabClass(mode === id)}>
              <Icon size={16} aria-hidden="true" /><span>{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
    <div role="region" aria-labelledby="compress-tab" id="compress-panel" hidden={mode !== "compress"}><ImageCompressor compact headingLevel={mode === "compress" ? headingLevel : "h2"} initialTargetKB={initialTargetKB} /></div>
    <div role="region" aria-labelledby="resize-tab" id="resize-panel" hidden={mode !== "resize"}><ImageResizer compact headingLevel={mode === "resize" ? headingLevel : "h2"} /></div>
    <div role="region" aria-labelledby="convert-tab" id="convert-panel" hidden={mode !== "convert"}><ImageCompressor compact variant="convert" headingLevel={mode === "convert" ? headingLevel : "h2"} initialFormat={initialFormat} /></div>
    <div role="region" aria-labelledby="crop-tab" id="crop-panel" hidden={mode !== "crop"}><ImageCropper headingLevel={mode === "crop" ? headingLevel : "h2"} /></div>
    <div role="region" aria-labelledby="watermark-tab" id="watermark-panel" hidden={mode !== "watermark"}><WatermarkStudio headingLevel={mode === "watermark" ? headingLevel : "h2"} /></div>
    <div role="region" aria-labelledby="favicon-tab" id="favicon-panel" hidden={mode !== "favicon"}><FaviconMaker headingLevel={mode === "favicon" ? headingLevel : "h2"} /></div>
    <div role="region" aria-labelledby="background-tab" id="background-panel" hidden={mode !== "background"}><BackgroundRemover headingLevel={mode === "background" ? headingLevel : "h2"} /></div>
  </>;
}
