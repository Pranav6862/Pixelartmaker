"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Box, Check, Clipboard, Code2, Download, FileJson2, Inbox, Layers3, Share2, ShieldCheck } from "lucide-react";
import { useTray } from "@/lib/tray-context";
import {
  renderPixelArt,
  type PaletteName,
  type PixelRender,
  type PixelSettings,
} from "@/lib/pixel-art";
import { trackEvent } from "@/lib/analytics";
import { compositePaletteSheet, makeCode, pixelGridToSvg, safeBaseName, type CodeLanguage } from "@/lib/export-formats";

interface ExportPanelProps {
  image: HTMLImageElement | null;
  fileName: string;
  rendered: PixelRender | null;
  settings: PixelSettings;
  onOpen3d?: () => void;
}

const CODE_OPTIONS: { id: CodeLanguage; label: string; extension: string }[] = [
  { id: "css", label: "CSS image", extension: "css" },
  { id: "html", label: "HTML Canvas", extension: "html" },
  { id: "js", label: "JavaScript", extension: "js" },
  { id: "svg", label: "SVG", extension: "svg" },
  { id: "python", label: "Python · Pillow", extension: "py" },
  { id: "p5", label: "p5.js", extension: "js" },
];

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function canvasToBlob(canvas: HTMLCanvasElement, type = "image/png"): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Your browser could not create the download.")), type);
  });
}

export default function ExportPanel({ image, fileName, rendered, settings, onOpen3d }: ExportPanelProps) {
  const [tab, setTab] = useState<"files" | "code">("files");
  const [language, setLanguage] = useState<CodeLanguage>("css");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const [pngScale, setPngScale] = useState(1);
  const baseName = safeBaseName(fileName);
  const ready = Boolean(image && rendered);

  const code = useMemo(() => tab === "code" && rendered ? makeCode(language, rendered, settings) : "", [tab, language, rendered, settings]);
  const displayedCode = ready ? code : "// Upload an image to generate export code.";
  const outputWidth = rendered ? rendered.width * pngScale : 0;
  const outputHeight = rendered ? rendered.height * pngScale : 0;
  const allowedScales = rendered ? [1, 2, 4].filter((scale) => Math.max(rendered.width, rendered.height) * scale <= 8192) : [1];
  const makePngCanvas = (source: HTMLCanvasElement, scale: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = source.width * scale;
    canvas.height = source.height * scale;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare the selected export size.");
    context.imageSmoothingEnabled = false;
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas;
  };

  const tray = useTray();
  const [trayNotice, setTrayNotice] = useState("");

  const handleSaveToTray = async () => {
    if (!rendered || !tray) return;
    setTrayNotice("Saving…");
    try {
      const canvas = makePngCanvas(rendered.preview, pngScale);
      const blob = await canvasToBlob(canvas);
      const saved = await tray.save({
        blob,
        name: `${baseName}${pngScale > 1 ? `-${pngScale}x` : ""}.png`,
        source: "Pixel editor",
      });
      setTrayNotice(saved ? "Saved to Tray - open any image tool to reuse it." : "");
    } catch (caught) {
      setTrayNotice(caught instanceof Error ? caught.message : "The image could not be added to the Tray.");
    }
    setTimeout(() => setTrayNotice(""), 4000);
  };

  const handleDownloadPng = async (suffix = "") => {
    if (!rendered) return;
    try {
      // Use Blob streaming directly from canvas to avoid base64 memory overhead
      const exportCanvas = makePngCanvas(rendered.preview, pngScale);
      const blob = await canvasToBlob(exportCanvas);
      downloadBlob(blob, `${baseName}${suffix}${pngScale > 1 ? `-${pngScale}x` : ""}.png`);
      trackEvent("export_completed", { format: suffix ? "transparent-png" : "png" });
      setNotice(suffix ? "Transparent PNG downloaded. Existing transparency is preserved." : "PNG downloaded.");
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "PNG export failed.");
    }
  };

  const handleSpriteSheet = async () => {
    if (!image) return;
    try {
      const palettes: PaletteName[] = ["Original", "Game Boy", "SNES-inspired", "Warm"];
      const frames = palettes.map((palette) => renderPixelArt(image, { ...settings, palette }));
      const sheet = compositePaletteSheet(frames);
      // Stream directly to Blob
      downloadBlob(await canvasToBlob(sheet), `${baseName}-sprite-sheet.png`);
      trackEvent("export_completed", { format: "sprite-sheet" });
      setNotice("2 × 2 palette sprite sheet downloaded.");
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "Sprite sheet export failed.");
    }
  };

  const handleSvg = () => {
    if (!rendered) return;
    try {
      const svg = pixelGridToSvg(rendered);
      // Stream SVG directly as Blob
      downloadBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), `${baseName}.svg`);
      trackEvent("export_completed", { format: "svg" });
      setNotice("SVG downloaded. Highly detailed images are embedded as PNG to keep the SVG manageable.");
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "SVG export failed.");
    }
  };

  const handleCopy = async () => {
    if (!rendered) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      trackEvent("export_completed", { format: "code-copy" });
      setNotice("Code copied to clipboard.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setNotice("Clipboard access was blocked. Use Download code instead.");
    }
  };

  const handleDownloadCode = () => {
    if (!rendered) return;
    const extension = CODE_OPTIONS.find((option) => option.id === language)?.extension ?? "txt";
    const mime = language === "svg" ? "image/svg+xml" : "text/plain;charset=utf-8";

    // Stream code as Blob to avoid base64 memory overhead for large SVG/HTML
    downloadBlob(new Blob([code], { type: mime }), `${baseName}-pixel-art.${extension}`);
    setNotice("Code file downloaded.");
  };

  const handleShare = async () => {
    if (!rendered) return;
    try {
      const blob = await canvasToBlob(rendered.preview);
      // Stream directly to File API
      const file = new File([blob], `${baseName}-pixel-art.png`, { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: "Pixel art made with Pixel Art Maker", files: [file] });
        setNotice("Artwork shared.");
      } else {
        downloadBlob(blob, file.name);
        setNotice("Your browser cannot share files directly, so the PNG was downloaded instead.");
      }
    } catch (caught) {
      if (caught instanceof Error && caught.name === "AbortError") return;
      setNotice(caught instanceof Error ? caught.message : "Could not share the artwork.");
    }
  };

  return (
    <section className="glass-surface flex h-full flex-col rounded-2xl">
      <div className="border-b border-white/5 p-5">
        <div className="mb-1 flex items-center gap-2 text-accent-emerald">
          <Download size={17} />
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em]">Export studio</span>
        </div>
        <h2 className="text-lg font-semibold text-accent-ivory">Take it with you</h2>
      </div>

      <div className="grid grid-cols-2 border-b border-white/5">
        <button
          type="button"
          onClick={() => setTab("files")}
          aria-pressed={tab === "files"}
          className={`py-3 text-xs font-semibold transition ${tab === "files" ? "border-b-2 border-accent-emerald text-accent-ivory" : "text-muted-foreground hover:text-accent-ivory"}`}
        >Files</button>
        <button
          type="button"
          onClick={() => setTab("code")}
          aria-pressed={tab === "code"}
          className={`py-3 text-xs font-semibold transition ${tab === "code" ? "border-b-2 border-accent-emerald text-accent-ivory" : "text-muted-foreground hover:text-accent-ivory"}`}
        >Code</button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        {tab === "files" ? (
          <div className="space-y-3">
            {!ready && (
              <p className="rounded-lg border border-white/10 bg-charcoal-800 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
                Upload an image to enable exports.
              </p>
            )}

            <div className="rounded-lg border border-white/10 bg-charcoal-900 p-3">
              <p className="text-xs font-semibold text-accent-ivory">PNG export size</p>
              <div className="mt-2 grid grid-cols-3 gap-1.5" role="group" aria-label="PNG export scale">
                {allowedScales.map((scale) => (
                  <button key={scale} type="button" disabled={!ready} aria-pressed={pngScale === scale} onClick={() => setPngScale(scale)} className={`min-h-9 rounded-md border px-2 text-xs font-semibold ${pngScale === scale ? "border-accent-cyan/60 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground hover:text-accent-ivory"}`}>
                    {scale}×{scale === 1 && " Native"}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">{ready ? `${outputWidth} × ${outputHeight} px · crisp nearest-neighbour scaling` : "Upload an image to choose an export size."}</p>
            </div>

            <button
              type="button"
              disabled={!ready}
              onClick={() => void handleDownloadPng()}
              className="glass-btn export-primary flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left"
            >
              <span className="text-xs font-semibold text-accent-ivory">Download PNG</span>
              <span className="truncate text-[10px] text-muted-foreground">Full-quality image</span>
              <Download size={15} className="ml-auto shrink-0 text-accent-ivory" />
            </button>

            {tray?.available ? (
              <button
                type="button"
                disabled={!ready}
                onClick={() => void handleSaveToTray()}
                className="glass-btn flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left"
              >
                <Inbox size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="text-xs font-semibold text-accent-ivory">Save to Tray</span>
                <span className="ml-auto truncate text-[10px] text-muted-foreground">Reuse in another tool</span>
                <Inbox size={14} className="shrink-0 text-muted-foreground/70" aria-hidden="true" />
              </button>
            ) : null}
            {trayNotice ? <p className="px-0.5 text-[11px] leading-4 text-accent-emerald">{trayNotice}</p> : null}

            <button
              type="button"
              disabled={!ready}
              onClick={() => void handleDownloadPng("-transparent")}
              className="glass-btn flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left"
            >
              <span className="text-xs font-semibold text-accent-ivory">Transparent PNG</span>
              <span className="truncate text-[10px] text-muted-foreground">Preserves transparency</span>
              <Download size={15} className="ml-auto shrink-0 text-muted-foreground/70" />
            </button>

            <p className="px-0.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.17em] text-muted-foreground">More formats</p>

            <button type="button" disabled={!ready} onClick={() => void handleSpriteSheet()} className="glass-btn flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left">
              <Layers3 size={16} className="shrink-0 text-muted-foreground" />
              <span className="text-xs font-semibold text-accent-ivory">Palette sheet</span>
              <span className="ml-auto truncate text-[10px] text-muted-foreground">Four palette variations</span>
              <Download size={14} className="shrink-0 text-muted-foreground/70" />
            </button>
            <button type="button" disabled={!ready} onClick={handleSvg} className="glass-btn flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left">
              <Code2 size={16} className="shrink-0 text-muted-foreground" />
              <span className="text-xs font-semibold text-accent-ivory">SVG artwork</span>
              <span className="ml-auto truncate text-[10px] text-muted-foreground">Scalable SVG export</span>
              <Download size={14} className="shrink-0 text-muted-foreground/70" />
            </button>
            <button type="button" disabled={!ready} onClick={() => void handleShare()} className="glass-btn flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left">
              <Share2 size={16} className="shrink-0 text-muted-foreground" />
              <span className="text-xs font-semibold text-accent-ivory">Share artwork</span>
              <span className="ml-auto truncate text-[10px] text-muted-foreground">Share using your device</span>
              <Share2 size={14} className="shrink-0 text-muted-foreground/70" />
            </button>
            <button type="button" disabled={!ready || !onOpen3d} onClick={onOpen3d} className="glass-btn flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left">
              <Box size={16} className="shrink-0 text-muted-foreground" />
              <span className="text-xs font-semibold text-accent-ivory">3D model</span>
              <span className="ml-auto truncate text-[10px] text-muted-foreground">GLB, OBJ, STL + PNG render</span>
              <ArrowUpRight size={14} className="shrink-0 text-muted-foreground/70" />
            </button>

            <p className="flex items-start gap-1.5 border-t border-white/5 px-0.5 pt-3 text-[10px] leading-relaxed text-muted-foreground">
              <ShieldCheck size={12} className="mt-0.5 shrink-0" />
              Processed locally in your browser. Files never leave your device.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <label htmlFor="code-language" className="block text-xs font-medium text-muted-foreground">Generate for</label>
            <select
              id="code-language"
              value={language}
              onChange={(event) => setLanguage(event.target.value as CodeLanguage)}
              className="min-h-10 w-full rounded-lg border border-white/10 bg-charcoal-900 px-3 text-sm text-accent-ivory"
            >
              {CODE_OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
            <div className="overflow-hidden rounded-xl border border-white/5 bg-charcoal-900">
              <div className="flex items-center justify-between border-b border-white/5 px-3 py-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground"><FileJson2 size={13} /> {CODE_OPTIONS.find((option) => option.id === language)?.extension}</span>
                <span className="text-[10px] text-muted-foreground">{ready ? "Ready" : "Waiting for image"}</span>
              </div>
              <pre className="max-h-[360px] min-h-32 overflow-auto whitespace-pre-wrap break-all p-3 text-[10px] leading-relaxed text-accent-ivory/80"><code>{displayedCode}</code></pre>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={!ready} onClick={() => void handleCopy()} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/10 bg-charcoal-900 px-3 text-xs font-semibold text-accent-ivory transition hover:border-accent-cyan/50 disabled:cursor-not-allowed disabled:opacity-40">
                {copied ? <Check size={14} className="text-accent-emerald" /> : <Clipboard size={14} />} {copied ? "Copied" : "Copy"}
              </button>
              <button type="button" disabled={!ready} onClick={handleDownloadCode} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-accent-cyan px-3 text-xs font-semibold text-charcoal-900 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
                <Download size={14} /> Download
              </button>
            </div>
          </div>
        )}
      </div>

      {notice && <p role="status" className="border-t border-white/5 px-4 py-3 text-[11px] leading-relaxed text-muted-foreground sm:px-5">{notice}</p>}
    </section>
  );
}
