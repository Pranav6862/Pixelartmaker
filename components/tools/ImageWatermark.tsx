"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CheckCircle2, Contrast, Download, Eye, EyeOff, Stamp } from "lucide-react";
import { countUsage } from "@/lib/usage-counter";
import ImageFilePicker from "@/components/tools/ImageFilePicker";

type Anchor = { row: "t" | "m" | "b"; col: "l" | "c" | "r" };

const ANCHORS: { anchor: Anchor; label: string }[] = [
  { anchor: { row: "t", col: "l" }, label: "Top left" },
  { anchor: { row: "t", col: "c" }, label: "Top center" },
  { anchor: { row: "t", col: "r" }, label: "Top right" },
  { anchor: { row: "m", col: "l" }, label: "Middle left" },
  { anchor: { row: "m", col: "c" }, label: "Center" },
  { anchor: { row: "m", col: "r" }, label: "Middle right" },
  { anchor: { row: "b", col: "l" }, label: "Bottom left" },
  { anchor: { row: "b", col: "c" }, label: "Bottom center" },
  { anchor: { row: "b", col: "r" }, label: "Bottom right" },
];

const SWATCHES = ["#ffffff", "#000000", "#22d3ee", "#34d399", "#f472b6", "#f59e0b"];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
const toggleClass = (active: boolean) => `min-h-10 rounded-lg border px-2 text-xs font-medium transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${active ? "border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory" : "border-white/10 bg-charcoal-900 text-muted-foreground hover:border-white/25 hover:text-accent-ivory"}`;
const swatchClass = (active: boolean) => `h-7 w-7 rounded-full border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${active ? "border-accent-cyan ring-2 ring-accent-cyan/50" : "border-white/20 hover:border-white/45"}`;
const inputClass = "mt-1 h-10 w-full rounded-lg border border-border bg-charcoal-900 px-3 text-sm text-accent-ivory placeholder:text-muted-foreground/60 focus:border-accent-cyan/60 focus:outline-none";

export default function ImageWatermark({ headingLevel = "h1", layout = "full" }: { headingLevel?: "h1" | "h2"; layout?: "full" | "panel" } = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const detailRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const previewUrlsRef = useRef<string[]>([]);

  const [image, setImage] = useState<{ name: string; width: number; height: number } | null>(null);
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [text, setText] = useState("© Your Name");
  const [anchor, setAnchor] = useState<Anchor>({ row: "b", col: "r" });
  const [sizePct, setSizePct] = useState(8);
  const [opacity, setOpacity] = useState(75);
  const [rotation, setRotation] = useState(0);
  const [color, setColor] = useState("#ffffff");
  const [outputMime, setOutputMime] = useState<"image/png" | "image/jpeg">("image/png");
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [shadow, setShadow] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      for (const url of previewUrlsRef.current) URL.revokeObjectURL(url);
      previewUrlsRef.current = [];
    };
  }, []);

  const draw = (options?: { target?: HTMLCanvasElement; forceWatermark?: boolean }) => {
    const source = imageRef.current;
    const canvas = options?.target ?? canvasRef.current;
    if (!source || !canvas) return;
    canvas.width = source.naturalWidth;
    canvas.height = source.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (outputMime === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(source, 0, 0);

    const label = text.trim();
    const fontSize = Math.max((sizePct / 100) * canvas.width, 8);
    const pad = canvas.width * 0.04;
    let x = canvas.width / 2;
    let y = anchor.row === "t" ? fontSize / 2 + pad : anchor.row === "b" ? canvas.height - fontSize / 2 - pad : canvas.height / 2;
    if (label) {
      ctx.save();
      ctx.globalAlpha = Math.min(Math.max(opacity, 0), 100) / 100;
      ctx.fillStyle = color;
      ctx.font = `600 ${fontSize}px "Inter Variable", Inter, system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const half = ctx.measureText(label).width / 2;
      x = anchor.col === "l" ? half + pad : anchor.col === "r" ? canvas.width - half - pad : canvas.width / 2;
      if (!compareOriginal || options?.forceWatermark) {
        ctx.translate(x, y);
        ctx.rotate((rotation * Math.PI) / 180);
        if (shadow) {
          // Legible on any background: an outline in the opposite tone plus a
          // soft shadow keeps the mark readable over white products, dark
          // scenes and busy backgrounds alike.
          const { r, g, b } = hexToRgb(color);
          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          ctx.lineWidth = Math.max(1.5, fontSize * 0.055);
          ctx.strokeStyle = lum > 140 ? "rgba(12,14,16,0.55)" : "rgba(255,255,255,0.5)";
          ctx.shadowColor = lum > 140 ? "rgba(0,0,0,0.45)" : "rgba(255,255,255,0.35)";
          ctx.shadowBlur = fontSize * 0.16;
          ctx.shadowOffsetX = fontSize * 0.025;
          ctx.shadowOffsetY = fontSize * 0.035;
          ctx.strokeText(label, 0, 0);
        }
        ctx.fillText(label, 0, 0);
      }
      ctx.restore();
    }

    // Detail inset: a 1:1 crop around the watermark so the result is legible
    // even when the full preview scales a large photo down. Skipped when
    // drawing to a temporary export canvas.
    const detail = options?.target ? null : detailRef.current;
    if (detail) {
      const sw = Math.min(canvas.width, Math.max(Math.round(fontSize * 5.5), 200));
      const sh = Math.min(canvas.height, Math.max(Math.round(fontSize * 2.4), 90));
      const sx = Math.max(0, Math.min(canvas.width - sw, Math.round(x - sw / 2)));
      const sy = Math.max(0, Math.min(canvas.height - sh, Math.round(y - sh / 2)));
      detail.width = sw;
      detail.height = sh;
      const dctx = detail.getContext("2d");
      if (dctx) dctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
    }
  };

  useEffect(() => {
    draw();
    // Redraw whenever a control changes; `image` tracks readiness via ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image, text, anchor, sizePct, opacity, rotation, color, shadow, outputMime, compareOriginal]);

  const handleFile = (file: File) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setNotice("Choose a PNG, JPEG or WebP image.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setNotice("That file is over 20 MB. Choose a smaller image.");
      return;
    }
    const url = URL.createObjectURL(file);
    previewUrlsRef.current.push(url);
    setThumbUrl(url);
    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      setImage({ name: file.name, width: img.naturalWidth, height: img.naturalHeight });
      setNotice("");
    };
    img.onerror = () => setNotice("That image could not be opened. Try re-saving it as a PNG or JPEG.");
    img.src = url;
  };

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    setBusy(true);
    // Export always carries the watermark — even while "Show original" is on,
    // which draws to a temporary canvas so the compare view stays put.
    const exportCanvas = compareOriginal ? document.createElement("canvas") : canvas;
    if (compareOriginal) draw({ target: exportCanvas, forceWatermark: true });
    exportCanvas.toBlob((blob) => {
      setBusy(false);
      if (!blob) {
        setNotice("The export could not be created. Try again.");
        return;
      }
      countUsage("image_watermark");
      const url = URL.createObjectURL(blob);
      previewUrlsRef.current.push(url);
      const anchorEl = document.createElement("a");
      const base = image.name.replace(/\.[^.]+$/, "");
      anchorEl.href = url;
      anchorEl.download = outputMime === "image/jpeg" ? `watermarked-${base}.jpg` : `watermarked-${base}.png`;
      anchorEl.click();
    }, outputMime, 0.92);
  };

  const clearImage = () => {
    imageRef.current = null;
    setImage(null);
    setThumbUrl(null);
    setNotice("");
    setCompareOriginal(false);
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  };

  const stepState = (index: number): "done" | "current" | "todo" => {
    if (index === 0) return image ? "done" : "current";
    return image ? "current" : "todo";
  };

  const panel = (
      <section id="image-watermark-tool" aria-label="Image watermark" className="glass-surface mt-10 rounded-2xl border border-border">
        <ol aria-label="Progress" className="flex flex-wrap items-center gap-2 border-b border-white/10 px-5 pb-4 pt-5 text-xs font-medium sm:px-8 xl:px-9">
          {["Choose image", "Style watermark", "Download"].map((label, index) => {
            const state = stepState(index);
            return (
              <li key={label} aria-current={state === "current" ? "step" : undefined} className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 ${state === "done" ? "border-accent-emerald/40 bg-accent-emerald/10 text-accent-emerald" : state === "current" ? "border-accent-cyan/50 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground"}`}>
                {state === "done" ? <CheckCircle2 size={13} aria-hidden="true" /> : <span aria-hidden="true" className="tabular-nums">{index + 1}</span>}
                <span>{label}</span>
                <span className="sr-only">{state === "done" ? "(done)" : state === "current" ? "(current step)" : ""}</span>
              </li>
            );
          })}
        </ol>

        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-5 p-5 sm:gap-7 sm:p-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.3fr)] lg:gap-8">
          <div className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-accent-ivory">1. Add an image</p>
              <p className="mt-1 text-xs text-muted-foreground">The original file stays unchanged — the watermark is exported as a new copy.</p>
            </div>
            <ImageFilePicker
              accept="image/png,image/jpeg,image/webp"
              title={image ? "Choose a different image" : "Choose an image"}
              description="PNG, JPEG or WebP · up to 20 MB"
              onFile={handleFile}
              fileInfo={image ? { name: image.name, meta: `${image.width} × ${image.height}`, thumbUrl: thumbUrl ?? undefined } : undefined}
              onClear={clearImage}
            />
            {notice ? <p role="alert" className="text-xs text-red-400">{notice}</p> : null}
            {image ? (
              <>
                <div>
                  <p className="text-sm font-semibold text-accent-ivory">2. Style the watermark</p>
                  <p className="mt-1 text-xs text-muted-foreground">Text, position and appearance — the preview updates as you adjust.</p>
                </div>

                <div>
                  <label htmlFor="watermark-text" className="text-xs font-medium text-muted-foreground">Watermark text</label>
                  <input id="watermark-text" type="text" value={text} onChange={(event) => setText(event.target.value)} placeholder="© Your Name" className={inputClass} />
                </div>

                <div>
                  <span className="block text-xs font-medium text-muted-foreground">Position</span>
                  <div className="mt-1.5 grid w-fit grid-cols-3 gap-2" role="group" aria-label="Watermark position">
                    {ANCHORS.map(({ anchor: item, label }) => {
                      const active = item.row === anchor.row && item.col === anchor.col;
                      return (
                        <button key={label} type="button" onClick={() => setAnchor(item)} aria-label={label} aria-pressed={active} title={label} className={`flex h-10 w-11 items-center justify-center ${toggleClass(active)}`}>
                          <span className={`block h-1.5 w-1.5 rounded-full ${active ? "bg-accent-cyan" : "bg-white/25"}`} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-muted-foreground"><label htmlFor="watermark-size">Size</label><span className="tabular-nums">{sizePct}%</span></div>
                    <input id="watermark-size" type="range" min={2} max={40} step={1} value={sizePct} onChange={(event) => setSizePct(Number(event.target.value))} className="pf-slider mt-1.5 w-full" style={{ "--value": `${((sizePct - 2) / 38) * 100}%` } as CSSProperties} />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-muted-foreground"><label htmlFor="watermark-opacity">Opacity</label><span className="tabular-nums">{opacity}%</span></div>
                    <input id="watermark-opacity" type="range" min={5} max={100} step={1} value={opacity} onChange={(event) => setOpacity(Number(event.target.value))} className="pf-slider mt-1.5 w-full" style={{ "--value": `${((opacity - 5) / 95) * 100}%` } as CSSProperties} />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-muted-foreground"><label htmlFor="watermark-rotation">Rotation</label><span className="tabular-nums">{rotation}°</span></div>
                    <input id="watermark-rotation" type="range" min={-45} max={45} step={1} value={rotation} onChange={(event) => setRotation(Number(event.target.value))} className="pf-slider mt-1.5 w-full" style={{ "--value": `${((rotation + 45) / 90) * 100}%` } as CSSProperties} />
                  </div>
                </div>

                <div className="flex flex-wrap items-end gap-5">
                  <div>
                    <span className="block text-xs font-medium text-muted-foreground">Color</span>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {SWATCHES.map((swatch) => (
                        <button key={swatch} type="button" onClick={() => setColor(swatch)} aria-label={`Watermark color ${swatch}`} aria-pressed={color === swatch} className={swatchClass(color === swatch)} style={{ backgroundColor: swatch }} />
                      ))}
                      <label className="ml-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-charcoal-800/70 text-[10px] text-muted-foreground transition hover:border-white/35 focus-within:outline focus-within:outline-2 focus-within:outline-accent-cyan" title="Custom color">
                        <input type="color" value={color} onChange={(event) => setColor(event.target.value)} className="h-0 w-0 opacity-0" aria-label="Custom watermark color" />
                        +
                      </label>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="watermark-output" className="text-xs font-medium text-muted-foreground">Output format</label>
                    <select id="watermark-output" value={outputMime} onChange={(event) => setOutputMime(event.target.value as "image/png" | "image/jpeg")} className={inputClass}>
                      <option value="image/png">PNG (keeps transparency)</option>
                      <option value="image/jpeg">JPEG (flattens)</option>
                    </select>
                  </div>
                  <div>
                    <span className="block text-xs font-medium text-muted-foreground">Legibility</span>
                    <button
                      type="button"
                      onClick={() => setShadow((value) => !value)}
                      aria-pressed={shadow}
                      className={`mt-1.5 inline-flex min-h-10 items-center gap-2 ${toggleClass(shadow)}`}
                    >
                      <Contrast size={14} aria-hidden="true" /> {shadow ? "Shadow & outline on" : "Shadow & outline off"}
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>

          <div className="flex min-h-[18rem] flex-col rounded-2xl border border-border bg-charcoal-900/40 p-5 text-center sm:min-h-[24rem] sm:p-7">
            <div className="flex w-full items-center justify-between gap-3">
              <p className="text-sm font-semibold text-accent-ivory">3. Preview and download</p>
              {image ? (
                <button type="button" onClick={() => setCompareOriginal((value) => !value)} aria-pressed={compareOriginal}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${compareOriginal ? "border-accent-cyan/60 bg-accent-cyan/10 text-accent-cyan" : "border-border text-muted-foreground hover:text-accent-ivory"}`}>
                  {compareOriginal ? <Eye size={13} aria-hidden="true" /> : <EyeOff size={13} aria-hidden="true" />}
                  {compareOriginal ? "Show watermark" : "Show original"}
                </button>
              ) : null}
            </div>
            <div className="flex flex-1 flex-col items-center justify-center">
              {image ? (
                <>
                  <canvas ref={canvasRef} className="max-h-[28rem] w-auto max-w-full object-contain" aria-label={compareOriginal ? "Original preview" : "Watermarked preview"} />
                  <div className="mt-4 w-full">
                    <p className="text-left text-[11px] font-medium text-muted-foreground">{compareOriginal ? "Original at 100%" : "Watermark at 100%"}</p>
                    <canvas ref={detailRef} className="mt-1.5 max-h-28 w-auto max-w-full rounded-lg border border-border bg-charcoal-900/60" aria-label="Zoomed detail preview" />
                  </div>
                  <button type="button" onClick={download} disabled={busy} className="mt-4 inline-flex min-h-11 w-full max-w-xs items-center justify-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan disabled:cursor-wait disabled:opacity-60">
                    {busy ? "Exporting…" : <><Download size={16} aria-hidden="true" /> Download watermarked image</>}
                  </button>
                  <p className="mt-2 text-[11px] text-muted-foreground">Saved as watermarked-{image.name.replace(/\.[^.]+$/, "")}.{outputMime === "image/jpeg" ? "jpg" : "png"} · full resolution</p>
                </>
              ) : (
                <>
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><Stamp size={22} aria-hidden="true" /></div>
                  <p className="mt-4 text-sm font-medium text-accent-ivory">Add an image to begin</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">The watermarked preview and a 100% detail view will show up here.</p>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
  );
  if (layout === "panel") return panel;
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <header className="mx-auto max-w-7xl pt-8 text-left">
        {headingLevel === "h1" ? <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Watermark images online</h1> : <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">Watermark images online</h2>}
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Stamp text over a photo, adjust the look with a live preview, and download the result. Everything stays in your browser.</p>
      </header>
      {panel}
    </div>
  );
}
