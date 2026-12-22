"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowLeftRight, Crop, Eraser, FileDown, Scaling, Sparkles } from "lucide-react";
import ImageCompressor from "@/components/tools/ImageCompressor";
import ImageResizer from "@/components/tools/ImageResizer";
import ImageCropper from "@/components/tools/ImageCropper";
import FaviconMaker from "@/components/tools/FaviconMaker";
import BackgroundRemover from "@/components/tools/BackgroundRemover";

export type ToolMode = "compress" | "resize" | "convert" | "crop" | "favicon" | "background";
type HeadingLevel = "h1" | "h2";

const modes: { id: ToolMode; label: string; href: string; icon: typeof FileDown }[] = [
  { id: "compress", label: "Image compressor", href: "/image-compressor", icon: FileDown },
  { id: "resize", label: "Image resizer", href: "/image-resizer", icon: Scaling },
  { id: "convert", label: "Image converter", href: "/image-converter", icon: ArrowLeftRight },
  { id: "crop", label: "Image cropper", href: "/image-cropper", icon: Crop },
  { id: "favicon", label: "Favicon maker", href: "/favicon-maker", icon: Sparkles },
  { id: "background", label: "Remove background", href: "/background-remover", icon: Eraser },
];

export default function ImageWorkflows({ initialMode = "compress", headingLevel = "h1" }: { initialMode?: ToolMode; headingLevel?: HeadingLevel }) {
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

  const tabClass = (selected: boolean) => `flex min-h-12 min-w-0 items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-center text-[11px] font-semibold leading-tight transition-all duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan sm:px-3 sm:text-xs lg:whitespace-nowrap lg:px-3.5 ${selected ? "border-accent-cyan/35 bg-gradient-to-b from-accent-cyan/20 via-accent-cyan/10 to-accent-cyan/[0.05] text-accent-cyan shadow-[0_6px_20px_rgba(88,230,224,0.14),inset_0_1px_0_rgba(255,255,255,0.18)]" : "border-transparent text-muted-foreground hover:bg-white/[0.04] hover:text-accent-ivory"}`;
  return <>
    <nav aria-label="Image tools" className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-6">
      <ul className="glass-surface mx-auto grid max-w-6xl grid-cols-2 gap-1 rounded-xl p-1.5 sm:grid-cols-3 lg:grid-cols-6">
        {modes.map(({ id, label, href, icon: Icon }) => (
          <li key={id}>
            <Link id={`${id}-tab`} href={href} prefetch={true} aria-current={mode === id ? "page" : undefined} className={tabClass(mode === id)}>
              <Icon size={16} aria-hidden="true" /><span>{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
    <div role="region" aria-labelledby="compress-tab" id="compress-panel" hidden={mode !== "compress"}><ImageCompressor compact headingLevel={mode === "compress" ? headingLevel : "h2"} /></div>
    <div role="region" aria-labelledby="resize-tab" id="resize-panel" hidden={mode !== "resize"}><ImageResizer compact headingLevel={mode === "resize" ? headingLevel : "h2"} /></div>
    <div role="region" aria-labelledby="convert-tab" id="convert-panel" hidden={mode !== "convert"}><ImageCompressor compact variant="convert" headingLevel={mode === "convert" ? headingLevel : "h2"} /></div>
    <div role="region" aria-labelledby="crop-tab" id="crop-panel" hidden={mode !== "crop"}><ImageCropper headingLevel={mode === "crop" ? headingLevel : "h2"} /></div>
    <div role="region" aria-labelledby="favicon-tab" id="favicon-panel" hidden={mode !== "favicon"}><FaviconMaker headingLevel={mode === "favicon" ? headingLevel : "h2"} /></div>
    <div role="region" aria-labelledby="background-tab" id="background-panel" hidden={mode !== "background"}><BackgroundRemover headingLevel={mode === "background" ? headingLevel : "h2"} /></div>
  </>;
}
