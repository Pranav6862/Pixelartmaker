"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { CheckCircle2, Download, Eraser, Paintbrush, Undo2, Wand2, X } from "lucide-react";
import { countUsage } from "@/lib/usage-counter";
import ImageFilePicker from "@/components/tools/ImageFilePicker";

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

const toggleClass = (active: boolean) => `min-h-10 rounded-lg border px-3 text-xs transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${active ? "border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory" : "border-white/10 bg-charcoal-900 text-accent-ivory hover:border-white/25 hover:bg-charcoal-800"}`;

export default function WatermarkRemover({ headingLevel = "h1", layout = "full" }: { headingLevel?: "h1" | "h2"; layout?: "full" | "panel" } = {}) {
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
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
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
    objectUrlsRef.current.push(url);
    setThumbUrl(url);
    const img = new Image();
    img.onload = () => {
      // Only record the image and flip state here — the canvases mount after
      // `image` is set, so sizing them must happen in the effect below.
      imageRef.current = img;
      strokesRef.current = [];
      resultRef.current = null;
      setImage({ name: file.name, width: img.naturalWidth, height: img.naturalHeight });
      setResultReady(false);
      setStrokeCount(0);
      setNotice("");
    };
    img.onerror = () => setNotice("That image could not be opened. Try re-saving it as a PNG or JPEG.");
    img.src = url;
  };

  // Set up the canvases and mask after an image loads. This must run
  // post-render: the canvas elements only exist once `image` is set, and doing
  // this inside img.onload found null refs and silently rejected every file.
  useEffect(() => {
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    const img = imageRef.current;
    if (!image || !canvas || !overlay || !img) return;
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.width = width;
    canvas.height = height;
    workRef.current = { width, height };
    maskRef.current = new Uint8Array(width * height);
    repaintOverlay();
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image]);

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
    if (!mask || !img || !canvas) {
      setNotice("Choose an image first, then brush over the watermark.");
      return;
    }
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
    setThumbUrl(null);
    setResultReady(false);
    setStrokeCount(0);
    setNotice("");
    const canvas = canvasRef.current;
    const overlay = overlayRef.current;
    if (canvas) { canvas.width = 0; canvas.height = 0; }
    if (overlay) { overlay.width = 0; overlay.height = 0; }
  };

  const stepState = (index: number): "done" | "current" | "todo" => {
    if (index === 0) return image ? "done" : "current";
    if (index === 1) return resultReady ? "done" : image ? "current" : "todo";
    return resultReady ? "current" : "todo";
  };

  const panel = (
      <section id="watermark-remover-tool" aria-label="Watermark remover" className="glass-surface mt-10 rounded-2xl border border-border">
        <ol aria-label="Progress" className="flex flex-wrap items-center gap-2 border-b border-white/10 px-5 pb-4 pt-5 text-xs font-medium sm:px-8 xl:px-9">
          {["Choose image", "Mark watermark", "Download"].map((label, index) => {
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

        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-5 p-5 sm:gap-7 sm:p-8 lg:grid-cols-2 lg:gap-8">
          <div className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-accent-ivory">1. Choose an image</p>
              <p className="mt-1 text-xs text-muted-foreground">The original stays untouched — you download a cleaned copy.</p>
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
                  <p className="text-sm font-semibold text-accent-ivory">2. Mark the watermark</p>
                  <p className="mt-1 text-xs text-muted-foreground">Paint over the whole mark with a little margin — the preview shows the marked area.</p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <label htmlFor="wmr-brush">Brush size</label>
                    <span className="tabular-nums">{brushSize} px</span>
                  </div>
                  <input id="wmr-brush" type="range" min={6} max={140} step={2} value={brushSize} onChange={(event) => setBrushSize(Number(event.target.value))} className="pf-slider mt-1.5 w-full" />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => setEraseMode(false)} aria-pressed={!eraseMode} className={`inline-flex items-center gap-2 ${toggleClass(!eraseMode)}`}><Paintbrush size={15} aria-hidden="true" /> Mark</button>
                  <button type="button" onClick={() => setEraseMode(true)} aria-pressed={eraseMode} className={`inline-flex items-center gap-2 ${toggleClass(eraseMode)}`}><Eraser size={15} aria-hidden="true" /> Unmark</button>
                  <button type="button" onClick={undo} disabled={!strokeCount} className={`inline-flex items-center gap-2 ${toggleClass(false)} disabled:cursor-not-allowed disabled:opacity-40`}><Undo2 size={15} aria-hidden="true" /> Undo</button>
                  <button type="button" onClick={clearMarks} disabled={!strokeCount} className={`inline-flex items-center gap-2 ${toggleClass(false)} disabled:cursor-not-allowed disabled:opacity-40`}><X size={15} aria-hidden="true" /> Clear marks</button>
                </div>

                <button type="button" onClick={removeWatermark} disabled={busy} className="min-h-12 w-full rounded-xl bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan disabled:cursor-wait disabled:opacity-60">
                  {busy ? `Removing… ${Math.round(progress * 100)}%` : "Remove watermark"}
                </button>
              </>
            ) : null}
          </div>

          <div className="flex min-h-[18rem] flex-col rounded-2xl border border-border bg-charcoal-900/40 p-5 text-center sm:min-h-[24rem] sm:p-7">
            <p className="self-start text-sm font-semibold text-accent-ivory">3. Preview and download</p>
            {/* Offscreen scratch canvas: brush strokes paint here, then redraw()
                composites it into the visible canvas. It must exist in the DOM
                for the refs to resolve — hiding it is intentional. */}
            <canvas ref={overlayRef} className="hidden" aria-hidden="true" />
            <div className="flex flex-1 flex-col items-center justify-center">
              {image ? (
                <>
                  <canvas
                    ref={canvasRef}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                    className="max-h-[24rem] w-auto max-w-full cursor-crosshair touch-none object-contain"
                    aria-label="Watermark marking canvas"
                  />
                  {resultReady ? (
                    <>
                      <button type="button" onClick={download} disabled={busy} className="mt-4 inline-flex min-h-11 w-full max-w-xs items-center justify-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan disabled:cursor-wait disabled:opacity-60">
                        <Download size={16} aria-hidden="true" /> Download cleaned image
                      </button>
                      <p className="mt-2 text-[11px] text-muted-foreground">Saved as cleaned-{image.name.replace(/\.[^.]+$/, "")}.{outputMime === "image/jpeg" ? "jpg" : "png"} · re-mark to refine</p>
                    </>
                  ) : (
                    <p className="mt-3 text-xs text-muted-foreground">Brush over the watermark, then press Remove watermark.</p>
                  )}
                </>
              ) : (
                <>
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><Wand2 size={22} aria-hidden="true" /></div>
                  <p className="mt-4 text-sm font-medium text-accent-ivory">Add an image to begin</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">Brush over the watermark to remove it — the preview will show up here.</p>
                </>
              )}
            </div>
            {image ? (
              <div className="mt-4 flex items-center justify-center gap-3 border-t border-white/10 pt-4">
                <label htmlFor="wmr-output" className="text-xs font-medium text-muted-foreground">Output</label>
                <select id="wmr-output" value={outputMime} onChange={(event) => setOutputMime(event.target.value as "image/png" | "image/jpeg")} className="h-9 rounded-lg border border-border bg-charcoal-900 px-2.5 text-xs text-accent-ivory focus:border-accent-cyan/60 focus:outline-none">
                  <option value="image/png">PNG</option>
                  <option value="image/jpeg">JPEG</option>
                </select>
              </div>
            ) : null}
          </div>
        </div>
      </section>
  );
  if (layout === "panel") return panel;
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <header className="mx-auto max-w-7xl pt-8 text-left">
        {headingLevel === "h1" ? <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Remove watermarks online</h1> : <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">Remove watermarks online</h2>}
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Brush over an unwanted watermark, stamp or text overlay — the marked area is rebuilt from the pixels around it, right in your browser.</p>
      </header>
      {panel}
    </div>
  );
}
