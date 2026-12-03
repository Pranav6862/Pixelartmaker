"use client";

import { useMemo, useState } from "react";
import { Check, Clipboard, Code2, Download, FileImage, FileJson2, Layers3, Share2 } from "lucide-react";
import {
  PALETTE_NAMES,
  renderPixelArt,
  type PaletteName,
  type PixelRender,
  type PixelSettings,
} from "@/lib/pixel-art";
import { trackEvent } from "@/lib/analytics";

interface ExportPanelProps {
  image: HTMLImageElement | null;
  fileName: string;
  rendered: PixelRender | null;
  settings: PixelSettings;
}

type CodeLanguage = "css" | "html" | "js" | "svg" | "python" | "p5";

const CODE_OPTIONS: { id: CodeLanguage; label: string; extension: string }[] = [
  { id: "css", label: "CSS image", extension: "css" },
  { id: "html", label: "HTML Canvas", extension: "html" },
  { id: "js", label: "JavaScript", extension: "js" },
  { id: "svg", label: "SVG", extension: "svg" },
  { id: "python", label: "Python · Pillow", extension: "py" },
  { id: "p5", label: "p5.js", extension: "js" },
];

function safeBaseName(name: string) {
  return name.replace(/\.[^.]+$/, "").trim().replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "") || "pixelforge-art";
}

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

function pixelGridToSvg(render: PixelRender): string {
  const grid = render.pixelGrid;
  const context = grid.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Could not read the pixel grid for SVG export.");
  const { width, height } = grid;
  const data = context.getImageData(0, 0, width, height).data;
  const pixelCount = width * height;
  const header = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${render.width}" height="${render.height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">`;

  // Keep very detailed art lightweight: a standards-compliant SVG can embed the PNG result.
  if (pixelCount > 40_000) {
    return `${header}\n  <image width="${width}" height="${height}" href="${render.preview.toDataURL("image/png")}" preserveAspectRatio="none"/>\n</svg>`;
  }

  const paths = new Map<string, { color: string; opacity: number; commands: string[] }>();
  for (let y = 0; y < height; y += 1) {
    let x = 0;
    while (x < width) {
      const offset = (y * width + x) * 4;
      const alpha = data[offset + 3];
      if (alpha === 0) { x += 1; continue; }
      const color = `#${[data[offset], data[offset + 1], data[offset + 2]].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
      const key = `${color}:${alpha}`;
      let run = 1;
      while (x + run < width) {
        const next = (y * width + x + run) * 4;
        if (data[next + 3] !== alpha || data[next] !== data[offset] || data[next + 1] !== data[offset + 1] || data[next + 2] !== data[offset + 2]) break;
        run += 1;
      }
      const group = paths.get(key) ?? { color, opacity: alpha / 255, commands: [] };
      group.commands.push(`M${x} ${y}h${run}v1h-${run}z`);
      paths.set(key, group);
      x += run;
    }
  }

  const body = Array.from(paths.values()).map(({ color, opacity, commands }) => {
    const alphaAttribute = opacity < 0.999 ? ` fill-opacity="${opacity.toFixed(3)}"` : "";
    return `  <path fill="${color}"${alphaAttribute} d="${commands.join("")}"/>`;
  }).join("\n");
  return `${header}\n${body}\n</svg>`;
}

function makeCode(language: CodeLanguage, render: PixelRender, settings: PixelSettings): string {
  const pngData = render.preview.toDataURL("image/png");
  const svg = pixelGridToSvg(render);
  const gridWidth = render.pixelGrid.width;
  const gridHeight = render.pixelGrid.height;
  const pythonDither = settings.dithering === "floyd-steinberg" ? "Image.Dither.FLOYDSTEINBERG" : "Image.Dither.NONE";

  switch (language) {
    case "css":
      return `.pixel-forge-art {\n  display: block;\n  width: ${render.width}px;\n  height: auto;\n  aspect-ratio: ${render.width} / ${render.height};\n  background: center / contain no-repeat url("${pngData}");\n  image-rendering: pixelated;\n}`;
    case "html":
      return `<!doctype html>\n<meta charset="utf-8">\n<title>PixelForge artwork</title>\n<canvas id="pixel-art" aria-label="Pixel art"></canvas>\n<script>\n  const image = new Image();\n  image.onload = () => {\n    const canvas = document.querySelector('#pixel-art');\n    canvas.width = image.naturalWidth;\n    canvas.height = image.naturalHeight;\n    canvas.style.maxWidth = '100%';\n    canvas.getContext('2d').drawImage(image, 0, 0);\n  };\n  image.src = '${pngData}';\n</script>`;
    case "js":
      return `// PixelForge output (${render.width} × ${render.height})\nconst image = new Image();\nimage.onload = () => {\n  const canvas = document.querySelector('#pixel-art');\n  if (!canvas) throw new Error('Add a canvas with id="pixel-art" first.');\n  canvas.width = ${render.width};\n  canvas.height = ${render.height};\n  const context = canvas.getContext('2d');\n  context.imageSmoothingEnabled = false;\n  context.drawImage(image, 0, 0);\n};\nimage.src = '${pngData}';`;
    case "svg":
      return svg;
    case "python":
      return `# PixelForge-style pixelation. Install Pillow with: pip install Pillow\nfrom PIL import Image\n\nPIXEL_SIZE = ${settings.pixelSize}\nCOLOR_LIMIT = ${settings.colorCount}\nDITHER = ${pythonDither}\nsource = Image.open("input.png").convert("RGBA")\nwidth, height = source.size\ngrid_size = (max(1, width // PIXEL_SIZE), max(1, height // PIXEL_SIZE))\nsmall_rgb = source.convert("RGB").resize(grid_size, Image.Resampling.BOX)\npalette_image = small_rgb.quantize(colors=COLOR_LIMIT, method=Image.Quantize.MEDIANCUT, dither=DITHER)\noutput = palette_image.convert("RGB").resize(source.size, Image.Resampling.NEAREST).convert("RGBA")\noutput.putalpha(source.getchannel("A").resize(source.size, Image.Resampling.NEAREST))\noutput.save("pixel-art.png")`;
    case "p5":
      return `// Add p5.js to your page before this sketch.\nlet pixelForgeImage;\nfunction preload() {\n  pixelForgeImage = loadImage('${pngData}');\n}\nfunction setup() {\n  pixelDensity(1);\n  createCanvas(${render.width}, ${render.height});\n  noSmooth();\n  image(pixelForgeImage, 0, 0);\n}`;
  }
}

export default function ExportPanel({ image, fileName, rendered, settings }: ExportPanelProps) {
  const [tab, setTab] = useState<"files" | "code">("files");
  const [language, setLanguage] = useState<CodeLanguage>("css");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const baseName = safeBaseName(fileName);
  const ready = Boolean(image && rendered);

  const code = useMemo(() => tab === "code" && rendered ? makeCode(language, rendered, settings) : "", [tab, language, rendered, settings]);
  const displayedCode = ready ? code : "// Upload an image to generate export code.";

  const handleDownloadPng = async (suffix = "") => {
    if (!rendered) return;
    try {
      // Use Blob streaming directly from canvas to avoid base64 memory overhead
      const blob = await canvasToBlob(rendered.preview);
      downloadBlob(blob, `${baseName}${suffix}.png`);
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
      const first = frames[0];
      const scale = Math.min(1, 1024 / Math.max(first.width, first.height));
      const tileWidth = Math.max(1, Math.round(first.width * scale));
      const tileHeight = Math.max(1, Math.round(first.height * scale));
      const sheet = document.createElement("canvas");
      sheet.width = tileWidth * 2;
      sheet.height = tileHeight * 2;
      const context = sheet.getContext("2d");
      if (!context) throw new Error("Could not create the sprite sheet.");
      context.imageSmoothingEnabled = false;
      frames.forEach((frame, index) => {
        const x = (index % 2) * tileWidth;
        const y = Math.floor(index / 2) * tileHeight;
        context.drawImage(frame.preview, x, y, tileWidth, tileHeight);
      });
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
        await navigator.share({ title: "Pixel art made with PixelForge", files: [file] });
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
    <section className="flex h-full flex-col rounded-2xl border border-white/10 bg-charcoal-800 shadow-soft">
      <div className="border-b border-white/5 p-5">
        <div className="mb-1 flex items-center gap-2 text-accent-emerald">
          <Download size={17} />
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em]">Export studio</span>
        </div>
        <h2 className="text-lg font-semibold text-accent-ivory">Take it with you</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Downloads are created locally from your current preview.</p>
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
          <div className="space-y-2">
            <button type="button" disabled={!ready} onClick={() => void handleDownloadPng()} className="export-row group border-accent-cyan/35">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-cyan/15 text-accent-cyan"><FileImage size={16} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-accent-ivory">PNG image</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">Lossless quality, keeps every pixel crisp</span>
              </span>
              <Download size={15} className="shrink-0 text-accent-cyan/80 transition group-hover:translate-y-0.5" />
            </button>
            <button type="button" disabled={!ready} onClick={() => void handleDownloadPng("-transparent")} className="export-row group">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-emerald/10 text-accent-emerald"><FileImage size={16} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-accent-ivory">Transparent PNG</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">Same quality, keeps the background empty</span>
              </span>
              <Download size={15} className="shrink-0 text-muted-foreground/70 transition group-hover:translate-y-0.5 group-hover:text-accent-ivory" />
            </button>
            <p className="px-0.5 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.17em] text-muted-foreground">More formats</p>
            <button type="button" disabled={!ready} onClick={() => void handleSpriteSheet()} className="export-row group">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-emerald/10 text-accent-emerald"><Layers3 size={16} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-accent-ivory">Palette sheet</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">Four palette variants, for game assets</span>
              </span>
              <Download size={15} className="shrink-0 text-muted-foreground/70 transition group-hover:translate-y-0.5 group-hover:text-accent-ivory" />
            </button>
            <button type="button" disabled={!ready} onClick={handleSvg} className="export-row group">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-emerald/10 text-accent-emerald"><Code2 size={16} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-accent-ivory">SVG artwork</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">Scales to any size; big images embed a PNG</span>
              </span>
              <Download size={15} className="shrink-0 text-muted-foreground/70 transition group-hover:translate-y-0.5 group-hover:text-accent-ivory" />
            </button>
            <button type="button" disabled={!ready} onClick={() => void handleShare()} className="export-row group">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-emerald/10 text-accent-emerald"><Share2 size={16} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-accent-ivory">Share artwork</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">Sends the PNG to another app</span>
              </span>
              <Share2 size={15} className="shrink-0 text-muted-foreground/70 transition group-hover:opacity-100 group-hover:text-accent-ivory" />
            </button>
            {!ready && <p className="rounded-lg border border-dashed border-white/10 px-3 py-4 text-center text-xs leading-relaxed text-muted-foreground">Upload an image to enable exports.</p>}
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
