"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Download, Eraser, Paintbrush, Undo2, Upload, Wand2, X } from "lucide-react";
import { countUsage } from "@/lib/usage-counter";

type Point = { x: number; y: number };
type Stroke = { points: Point[]; size: number; erase: boolean };

const MAX_SIDE = 2048;
const ITERATIONS = 180;

function stamp(mask: Uint8Array, w: number, h: number, cx: number, cy: number, radius: number, value: number) {
  const r2 = radius * radius;
  const x0 = Math.max(0, Math.floor(cx - radius));
  const x1 = Math.min(w - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const y1 = Math.min(h - 1, Math.ceil(cy + radius));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) mask[y * w + x] = value;
    }
  }
}

/** Seed masked pixels from their boundary and diffuse the fill inward. */
async function inpaint(
  src: Uint8ClampedArray,
  mask: Uint8Array,
  w: number,
  h: number,
  out: Uint8ClampedArray,
  onProgress: (fraction: number) => void,
): Promise<void> {
  out.set(src);
  const masked: number[] = [];
  for (let i = 0; i < mask.length; i++) if (mask[i]) masked.push(i);
  if (!masked.length) {
    onProgress(1);
    return;
  }

  // 1. Boundary seeding: masked pixels touching known pixels take the mean of
  //    those neighbors, then a BFS propagates colors into the interior.
  const visited = new Uint8Array(w * h);
  let queue: number[] = [];
  for (const i of masked) {
    const x = i % w;
    const y = (i / w) | 0;
    let r = 0, g = 0, b = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const ni = ny * w + nx;
        if (mask[ni]) continue;
        const j = ni * 4;
        r += out[j]; g += out[j + 1]; b += out[j + 2]; n++;
      }
    }
    if (n > 0) {
      const o = i * 4;
      out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
      visited[i] = 1;
      queue.push(i);
    }
  }
  let head = 0;
  while (head < queue.length) {
    const i = queue[head++];
    const x = i % w;
    const y = (i / w) | 0;
    const o = i * 4;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const ni = ny * w + nx;
        if (!mask[ni] || visited[ni]) continue;
        const p = ni * 4;
        out[p] = out[o]; out[p + 1] = out[o + 1]; out[p + 2] = out[o + 2]; out[p + 3] = 255;
        visited[ni] = 1;
        queue.push(ni);
      }
    }
  }
  queue = [];

  // 2. Diffusion: repeatedly average each masked pixel with its neighborhood,
  //    only inside the mask — the rest of the image stays untouched.
  for (let it = 0; it < ITERATIONS; it++) {
    for (const i of masked) {
      const x = i % w;
      const y = (i / w) | 0;
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = (ny * w + nx) * 4;
          r += out[j]; g += out[j + 1]; b += out[j + 2]; n++;
        }
      }
      const o = i * 4;
      out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
    }
    if (it % 20 === 19) {
      onProgress((it + 1) / ITERATIONS);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  // 3. Feather the seam: unmasked pixels directly against the fill blend a
  //    little toward it so the patch edge does not read as a hard line.
  const feather = new Map<number, number>();
  for (const i of masked) {
    const x = i % w;
    const y = (i / w) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const ni = ny * w + nx;
        if (mask[ni]) continue;
        feather.set(ni, (feather.get(ni) ?? 0) + 1);
      }
    }
  }
  for (const [ni, hits] of feather) {
    let fr = 0, fg = 0, fb = 0;
    const x = ni % w;
    const y = (ni / w) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const mi = ny * w + nx;
        if (!mask[mi]) continue;
        const j = mi * 4;
        fr += out[j]; fg += out[j + 1]; fb += out[j + 2];
      }
    }
    const j = ni * 4;
    const blend = Math.min(0.45, 0.2 * hits);
    out[j] = out[j] * (1 - blend) + (fr / hits) * blend;
    out[j + 1] = out[j + 1] * (1 - blend) + (fg / hits) * blend;
    out[j + 2] = out[j + 2] * (1 - blend) + (fb / hits) * blend;
  }
  onProgress(1);
}

export default function WatermarkRemover({ headingLevel = "h1" }: { headingLevel?: "h1" | "h2" } = {}) {
  const Heading = headingLevel;
  const fileRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const maskRef = useRef<Uint8Array | null>(null);
  const workRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const resultRef = useRef<ImageData | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const drawingRef = useRef<Stroke | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const [image, setImage] = useState<{ name: string; width: number; height: number } | null>(null);
  const [brushSize, setBrushSize] = useState(36);
  const [eraseMode, setEraseMode] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [resultReady, setResultReady] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);
  const [outputMime, setOutputMime] = useState<"image/png" | "image/jpeg">("image/png");

  useEffect(() => {
    return () => {
      for (const url of objectUrlsRef.current) URL.revokeObjectURL(url);
      objectUrlsRef.current = [];
    };
  }, []);

  const redraw = () => {
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    const img = imageRef.current;
    if (!canvas || !overlay || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (resultReady && resultRef.current) {
      ctx.putImageData(resultRef.current, 0, 0);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.drawImage(overlay, 0, 0);
    }
  };

  useEffect(() => {
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image, resultReady, strokeCount]);

  const repaintOverlay = () => {
    const overlay = overlayRef.current;
    const mask = maskRef.current;
    const { width, height } = workRef.current;
    if (!overlay || !mask) return;
    const ctx = overlay.getContext("2d");
    if (!ctx) return;
    overlay.width = width;
    overlay.height = height;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "rgba(34, 211, 238, 0.5)";
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (mask[y * width + x]) ctx.fillRect(x, y, 1, 1);
      }
    }
  };

  const rebuildFromStrokes = () => {
    const mask = maskRef.current;
    const { width, height } = workRef.current;
    if (!mask) return;
    mask.fill(0);
    for (const stroke of strokesRef.current) {
      const radius = stroke.size / 2;
      let previous = stroke.points[0];
      if (previous) stamp(mask, width, height, previous.x, previous.y, radius, stroke.erase ? 0 : 1);
      for (const point of stroke.points.slice(1)) {
        const dx = point.x - previous.x;
        const dy = point.y - previous.y;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / Math.max(1, radius * 0.4)));
        for (let s = 1; s <= steps; s++) {
          stamp(mask, width, height, previous.x + (dx * s) / steps, previous.y + (dy * s) / steps, radius, stroke.erase ? 0 : 1);
        }
        previous = point;
      }
    }
    repaintOverlay();
    setResultReady(false);
    setStrokeCount(strokesRef.current.length);
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setNotice("Choose a PNG, JPEG or WebP image.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setNotice("That file is over 20 MB. Choose a smaller image.");
      return;
    }
    const url = URL.createObjectURL(file);
    objectUrlsRef.current.push(url);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = canvasRef.current;
      const overlay = overlayRef.current;
      if (!canvas || !overlay) return;
      canvas.width = width;
      canvas.height = height;
      overlay.width = width;
      overlay.height = height;
      workRef.current = { width, height };
      maskRef.current = new Uint8Array(width * height);
      strokesRef.current = [];
      resultRef.current = null;
      imageRef.current = img;
      repaintOverlay();
      setImage({ name: file.name, width: img.naturalWidth, height: img.naturalHeight });
      setResultReady(false);
      setStrokeCount(0);
      setNotice("");
    };
    img.onerror = () => setNotice("That image could not be opened. Try re-saving it as a PNG or JPEG.");
    img.src = url;
  };

  const toWorkPoint = (event: ReactPointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const paintSegment = (from: Point, to: Point, stroke: Stroke) => {
    const mask = maskRef.current;
    const overlay = overlayRef.current;
    const { width, height } = workRef.current;
    if (!mask || !overlay) return;
    const ctx = overlay.getContext("2d");
    if (!ctx) return;
    const radius = stroke.size / 2;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / Math.max(1, radius * 0.4)));
    ctx.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
    ctx.fillStyle = "rgba(34, 211, 238, 0.5)";
    for (let s = 1; s <= steps; s++) {
      const x = from.x + (dx * s) / steps;
      const y = from.y + (dy * s) / steps;
      stamp(mask, width, height, x, y, radius, stroke.erase ? 0 : 1);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    redraw();
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!image || busy) return;
    event.preventDefault();
    (event.target as HTMLCanvasElement).setPointerCapture(event.pointerId);
    if (resultReady) {
      resultRef.current = null;
      setResultReady(false);
    }
    const point = toWorkPoint(event);
    const stroke: Stroke = { points: [point], size: brushSize, erase: eraseMode };
    drawingRef.current = stroke;
    paintSegment(point, point, stroke);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const stroke = drawingRef.current;
    if (!stroke) return;
    const point = toWorkPoint(event);
    const previous = stroke.points[stroke.points.length - 1];
    stroke.points.push(point);
    paintSegment(previous, point, stroke);
  };

  const onPointerUp = () => {
    const stroke = drawingRef.current;
    if (!stroke) return;
    drawingRef.current = null;
    strokesRef.current.push(stroke);
    setStrokeCount(strokesRef.current.length);
    setNotice("");
  };

  const undo = () => {
    strokesRef.current.pop();
    rebuildFromStrokes();
  };

  const clearMarks = () => {
    strokesRef.current = [];
    rebuildFromStrokes();
  };

  const removeWatermark = async () => {
    const mask = maskRef.current;
    const img = imageRef.current;
    const canvas = canvasRef.current;
    if (!mask || !img || !canvas) return;
    let marked = 0;
    for (let i = 0; i < mask.length; i++) if (mask[i]) marked++;
    if (!marked) {
      setNotice("Brush over the watermark first, then press Remove watermark.");
      return;
    }
    setBusy(true);
    setProgress(0);
    setNotice("");
    await new Promise((resolve) => setTimeout(resolve, 30));
    try {
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("no 2d context");
      ctx.canvas.width = canvas.width;
      ctx.canvas.height = canvas.height;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const src = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const resultData = new ImageData(canvas.width, canvas.height);
      await inpaint(src, mask, canvas.width, canvas.height, resultData.data, setProgress);
      resultRef.current = resultData;
      setResultReady(true);
    } catch {
      setNotice("The watermark could not be removed from this image. Try re-saving it as a PNG first.");
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas || !resultRef.current) return;
    setBusy(true);
    canvas.toBlob((blob) => {
      setBusy(false);
      if (!blob) {
        setNotice("The export could not be created. Try again.");
        return;
      }
      countUsage("watermark_removal");
      const url = URL.createObjectURL(blob);
      objectUrlsRef.current.push(url);
      const anchorEl = document.createElement("a");
      const base = image?.name.replace(/\.[^.]+$/, "") ?? "image";
      anchorEl.href = url;
      anchorEl.download = outputMime === "image/jpeg" ? `cleaned-${base}.jpg` : `cleaned-${base}.png`;
      anchorEl.click();
    }, outputMime, 0.92);
  };

  const clearImage = () => {
    imageRef.current = null;
    maskRef.current = null;
    resultRef.current = null;
    strokesRef.current = [];
    setImage(null);
    setResultReady(false);
    setStrokeCount(0);
    setNotice("");
    if (fileRef.current) fileRef.current.value = "";
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    if (canvas) { canvas.width = 0; canvas.height = 0; }
    if (overlay) { overlay.width = 0; overlay.height = 0; }
  };

  return (
    <section id="watermark-remover-tool" aria-label="Watermark remover" className="mt-2">
      <div className="mb-4 grid gap-2">
        <Heading id="watermark-remover-heading" className="text-3xl font-semibold tracking-tight text-accent-ivory">Brush over the watermark</Heading>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">Mark the watermark, stamp or text you want gone — the marked area is rebuilt from the surrounding pixels. Everything stays in your browser.</p>
      </div>

      {notice ? (
        <div className="mb-4 rounded-xl border border-red-300/40 bg-red-950/30 px-3.5 py-2.5 text-sm leading-6 text-red-100" role="alert">{notice}</div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="glass-surface flex flex-col gap-7 rounded-2xl p-6">
          <div>
            <h2 className="text-sm font-semibold text-accent-ivory">1. Choose an image</h2>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl bg-accent-cyan px-4 py-2 text-sm font-semibold text-ink transition hover:bg-accent-cyan/85">
                <Upload size={16} aria-hidden="true" /> Choose image
              </button>
              {image ? (
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-charcoal-800/70 px-3 py-2 text-xs font-medium text-muted-foreground">
                  {image.name} · {image.width} × {image.height}
                  <button type="button" onClick={clearImage} aria-label="Remove image" className="rounded-full p-0.5 transition hover:bg-white/10 hover:text-accent-ivory"><X size={13} aria-hidden="true" /></button>
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">PNG, JPEG or WebP · up to 20 MB</span>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => handleFile(event.target.files?.[0])} />
          </div>

          <div>
            <h2 className="text-sm font-semibold text-accent-ivory">2. Mark the watermark</h2>
            <div className="mt-3 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <label htmlFor="wmr-brush">Brush size</label>
                  <span className="tabular-nums">{brushSize} px</span>
                </div>
                <input id="wmr-brush" type="range" min={6} max={140} step={2} value={brushSize} onChange={(event) => setBrushSize(Number(event.target.value))} className="pf-slider mt-1.5 w-full" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setEraseMode(false)} aria-pressed={!eraseMode}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition ${!eraseMode ? "border-accent-cyan/60 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground hover:border-white/25 hover:text-accent-ivory"}`}>
                  <Paintbrush size={15} aria-hidden="true" /> Mark
                </button>
                <button type="button" onClick={() => setEraseMode(true)} aria-pressed={eraseMode}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition ${eraseMode ? "border-accent-cyan/60 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground hover:border-white/25 hover:text-accent-ivory"}`}>
                  <Eraser size={15} aria-hidden="true" /> Unmark
                </button>
                <button type="button" onClick={undo} disabled={!strokeCount} className="glass-btn inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold">
                  <Undo2 size={15} aria-hidden="true" /> Undo
                </button>
                <button type="button" onClick={clearMarks} disabled={!strokeCount} className="glass-btn inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold">
                  <X size={15} aria-hidden="true" /> Clear marks
                </button>
              </div>
              <p className="text-xs leading-5 text-muted-foreground">Paint over the whole watermark with a little margin around it. Works best on plain or smooth backgrounds — cover the mark completely for a clean fill.</p>
            </div>
          </div>
        </div>

        <div className="glass-surface flex flex-col rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-accent-ivory">3. Preview and download</h2>
          <div className="mt-4 flex min-h-64 flex-1 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-charcoal-800/70">
            {image ? (
              <canvas
                ref={canvasRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                className="max-h-[26rem] w-auto max-w-full cursor-crosshair touch-none object-contain"
                aria-label="Watermark marking canvas"
              />
            ) : (
              <div className="px-6 py-10 text-center">
                <Wand2 size={34} className="mx-auto text-muted-foreground/50" aria-hidden="true" />
                <p className="mt-3 text-sm text-muted-foreground">Choose an image, then brush over the watermark to remove it.</p>
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={removeWatermark} disabled={!image || busy}
                className={`glass-btn inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold ${!image || busy ? "pointer-events-none opacity-40" : ""}`}>
                <Wand2 size={15} aria-hidden="true" /> {busy ? `Removing… ${Math.round(progress * 100)}%` : "Remove watermark"}
              </button>
              <button type="button" onClick={download} disabled={!resultReady || busy}
                className={`glass-btn inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold ${!resultReady || busy ? "pointer-events-none opacity-40" : ""}`}>
                <Download size={15} aria-hidden="true" /> Download
              </button>
            </div>
            <div className="flex items-center gap-3">
              <select value={outputMime} onChange={(event) => setOutputMime(event.target.value as "image/png" | "image/jpeg")} aria-label="Output format" className="rounded-xl border border-white/10 bg-charcoal-800/60 px-3 py-2 text-xs text-accent-ivory focus:border-accent-cyan/60 focus:outline-none">
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
              </select>
              <p className="text-xs text-muted-foreground">{resultReady ? "Result ready — re-mark to refine." : "Marks stay editable until you download."}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
