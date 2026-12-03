"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Box, Check, Clipboard, Code2, Download, FileJson2, Layers3, Share2, ShieldCheck } from "lucide-react";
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
  onOpen3d?: () => void;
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
  return name.replace(/\.[^.]+$/, "").trim().replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "") || "pixel-art-garden";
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
      return `.pixel-art-garden {\n  display: block;\n  width: ${render.width}px;\n  height: auto;\n  aspect-ratio: ${render.width} / ${render.height};\n  background: center / contain no-repeat url("${pngData}");\n  image-rendering: pixelated;\n}`;
    case "html":
      return `<!doctype html>\n<meta charset="utf-8">\n<title>Pixel Art Garden artwork</title>\n<canvas id="pixel-art" aria-label="Pixel art"></canvas>\n<script>\n  const image = new Image();\n  image.onload = () => {\n    const canvas = document.querySelector('#pixel-art');\n    canvas.width = image.naturalWidth;\n    canvas.height = image.naturalHeight;\n    canvas.style.maxWidth = '100%';\n    canvas.getContext('2d').drawImage(image, 0, 0);\n  };\n  image.src = '${pngData}';\n</script>`;
    case "js":
      return `// Pixel Art Garden output (${render.width} × ${render.height})\nconst image = new Image();\nimage.onload = () => {\n  const canvas = document.querySelector('#pixel-art');\n  if (!canvas) throw new Error('Add a canvas with id="pixel-art" first.');\n  canvas.width = ${render.width};\n  canvas.height = ${render.height};\n  const context = canvas.getContext('2d');\n  context.imageSmoothingEnabled = false;\n  context.drawImage(image, 0, 0);\n};\nimage.src = '${pngData}';`;
    case "svg":
      return svg;
    case "python":
      return `# Pixel Art Garden-style pixelation. Install Pillow with: pip install Pillow\nfrom PIL import Image\n\nPIXEL_SIZE = ${settings.pixelSize}\nCOLOR_LIMIT = ${settings.colorCount}\nDITHER = ${pythonDither}\nsource = Image.open("input.png").convert("RGBA")\nwidth, height = source.size\ngrid_size = (max(1, width // PIXEL_SIZE), max(1, height // PIXEL_SIZE))\nsmall_rgb = source.convert("RGB").resize(grid_size, Image.Resampling.BOX)\npalette_image = small_rgb.quantize(colors=COLOR_LIMIT, method=Image.Quantize.MEDIANCUT, dither=DITHER)\noutput = palette_image.convert("RGB").resize(source.size, Image.Resampling.NEAREST).convert("RGBA")\noutput.putalpha(source.getchannel("A").resize(source.size, Image.Resampling.NEAREST))\noutput.save("pixel-art.png")`;
    case "p5":
      return `// Add p5.js to your page before this sketch.\nlet pixelArtGardenImage;\nfunction preload() {\n  pixelArtGardenImage = loadImage('${pngData}');\n}\nfunction setup() {\n  pixelDensity(1);\n  createCanvas(${render.width}, ${render.height});\n  noSmooth();\n  image(pixelArtGardenImage, 0, 0);\n}`;
  }
}

export default function ExportPanel({ image, fileName, rendered, settings, onOpen3d }: ExportPanelProps) {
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
        await navigator.share({ title: "Pixel art made with Pixel Art Garden", files: [file] });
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

            <button
              type="button"
              disabled={!ready}
              onClick={() => void handleDownloadPng()}
              className={`flex w-full items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold transition ${ready ? "bg-accent-emerald text-charcoal-900 hover:brightness-110 active:scale-[0.98]" : "cursor-not-allowed bg-white/5 text-muted-foreground/70 opacity-60"}`}
            >
              <span>Download PNG</span>
              <span className={`text-[10px] font-medium ${ready ? "text-charcoal-900/70" : "text-muted-foreground"}`}>Full-quality image</span>
              <Download size={16} className="ml-auto shrink-0" />
            </button>

            <button
              type="button"
              disabled={!ready}
              onClick={() => void handleDownloadPng("-transparent")}
              className={`flex w-full items-center gap-2.5 rounded-xl border border-white/10 bg-charcoal-900 px-4 py-2.5 text-left transition ${ready ? "text-accent-ivory hover:border-white/25 hover:bg-charcoal-700 active:scale-[0.99]" : "cursor-not-allowed text-muted-foreground/70 opacity-60"}`}
            >
              <span className="text-sm font-semibold">Transparent PNG</span>
              <span className="text-[10px] text-muted-foreground">Preserves transparency</span>
              <Download size={15} className="ml-auto shrink-0 text-muted-foreground/70" />
            </button>

            <p className="px-0.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.17em] text-muted-foreground">More formats</p>

            <button type="button" disabled={!ready} onClick={() => void handleSpriteSheet()} className="export-row border-white/10 hover:border-white/25">
              <Layers3 size={16} className="shrink-0 text-muted-foreground" />
              <span className="text-xs font-semibold text-accent-ivory">Palette sheet</span>
              <span className="ml-auto truncate text-[10px] text-muted-foreground">Four palette variations</span>
              <Download size={14} className="shrink-0 text-muted-foreground/70" />
            </button>
            <button type="button" disabled={!ready} onClick={handleSvg} className="export-row border-white/10 hover:border-white/25">
              <Code2 size={16} className="shrink-0 text-muted-foreground" />
              <span className="text-xs font-semibold text-accent-ivory">SVG artwork</span>
              <span className="ml-auto truncate text-[10px] text-muted-foreground">Scalable SVG export</span>
              <Download size={14} className="shrink-0 text-muted-foreground/70" />
            </button>
            <button type="button" disabled={!ready} onClick={() => void handleShare()} className="export-row border-white/10 hover:border-white/25">
              <Share2 size={16} className="shrink-0 text-muted-foreground" />
              <span className="text-xs font-semibold text-accent-ivory">Share artwork</span>
              <span className="ml-auto truncate text-[10px] text-muted-foreground">Share using your device</span>
              <Share2 size={14} className="shrink-0 text-muted-foreground/70" />
            </button>
            <button type="button" disabled={!ready || !onOpen3d} onClick={onOpen3d} className="export-row border-white/10 hover:border-white/25">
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
