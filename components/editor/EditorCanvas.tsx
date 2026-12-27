"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ImagePlus, LoaderCircle, Minus, Plus, Redo2, Undo2, Upload } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { renderPixelArt, type PixelRender, type PixelSettings } from "@/lib/pixel-art";
import type { DepthMap } from "@/lib/depth";
import SceneErrorBoundary from "@/components/shared/SceneErrorBoundary";

// Lazy-load three.js only when the 3D view is opened; keeps the editor bundle light.
// A failed chunk load shows the same message as a WebGL failure instead of
// spinning on "Building 3D…" forever.
const ThreePixelPreview = dynamic(
  () =>
    import("@/components/editor/ThreePixelPreview").catch(() => ({
      default: function ThreePreviewUnavailable() {
        return (
          <div className="flex min-h-64 items-center justify-center rounded-xl border border-white/10 bg-charcoal-800 px-6 text-center text-sm text-muted-foreground">
            3D view is unavailable on this device — the 2D preview above still works.
          </div>
        );
      },
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-64 items-center justify-center rounded-xl border border-white/10 bg-charcoal-800 text-sm text-muted-foreground">
        Building 3D…
      </div>
    ),
  },
);

interface EditorCanvasProps {
  image: HTMLImageElement | null;
  /** What the pipeline consumes: the original, or the keyed cutout. */
  source: HTMLImageElement | HTMLCanvasElement | null;
  /** 3D form: styled pixel blocks, or the image inflated into a smooth solid. */
  form: "pixel" | "smooth";
  settings: PixelSettings;
  rendered: PixelRender | null;
  comparison: boolean;
  onImageUpload: (image: HTMLImageElement, fileName: string, dataUrl: string, fileSize: number) => void;
  onProcessed: (render: PixelRender | null) => void;
  onFormChange: (form: "pixel" | "smooth") => void;
  /** Optional AI depth map; null keeps the default silhouette relief. */
  depth?: DepthMap | null;
  /** Progress of the optional depth model, for a quiet status line. */
  depthStatus?: "idle" | "loading" | "error";
  /** 0..1 download progress of the depth model's first load. */
  depthProgress?: number;
  view3d: boolean;
  onView3dChange: (view3d: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const MAX_FILE_SIZE = 20 * 1024 * 1024;

function drawPreviewCanvas(canvas: HTMLCanvasElement | null, render: PixelRender | null) {
  if (!canvas || !render) return;
  const context = canvas.getContext("2d");
  if (!context) return;
  canvas.width = render.width;
  canvas.height = render.height;
  context.imageSmoothingEnabled = false;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(render.preview, 0, 0);
}

export default function EditorCanvas({
  image,
  source,
  form,
  settings,
  rendered,
  comparison,
  onImageUpload,
  onProcessed,
  onFormChange,
  depth = null,
  depthStatus = "idle",
  depthProgress = 0,
  view3d,
  onView3dChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: EditorCanvasProps) {
  const visibleCanvasRef = useRef<HTMLCanvasElement>(null);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [readyFor, setReadyFor] = useState<{ render: PixelRender | null; form: string }>({ render: null, form: "" });
  const sceneReady = readyFor.render === rendered && readyFor.form === form;
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const attachVisibleCanvas = useCallback((canvas: HTMLCanvasElement | null) => {
    visibleCanvasRef.current = canvas;
    // AnimatePresence can mount its child after the render state updates; draw again on ref attach.
    drawPreviewCanvas(canvas, rendered);
  }, [rendered]);
  // Read the latest render/form when the scene reports ready, so a slow scene
  // build can never mark a stale result as ready and leave the loading state up.
  const sceneInputsRef = useRef({ render: rendered, form });
  sceneInputsRef.current = { render: rendered, form };
  // Release the previous render's memory when a new one lands, without racing
  // the scene's ready signal for the new render.
  useEffect(() => {
    setReadyFor((prev) => (prev.render === rendered ? prev : { render: null, form: "" }));
  }, [rendered]);

  useEffect(() => {
    if (!source) {
      onProcessed(null);
      setProcessing(false);
      return;
    }

    let cancelled = false;
    setProcessing(true);
    setError(null);
    onProcessed(null);

    // Rendering happens in the next frame; cancelling it on change drops stale work when settings move fast.
    const frame = window.requestAnimationFrame(() => {
      if (cancelled) return;
      try {
        const nextRender = renderPixelArt(source, settings);
        if (!cancelled) onProcessed(nextRender);
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error && caught.message ? caught.message : "Could not process this image.");
        }
      } finally {
        if (!cancelled) setProcessing(false);
      }
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [source, settings, onProcessed]);

  useEffect(() => {
    drawPreviewCanvas(visibleCanvasRef.current, rendered);
  }, [rendered, comparison, image]);

  const loadFile = useCallback((file?: File) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file such as PNG, JPEG or WebP.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("This image is larger than 20 MB. Please choose a smaller file.");
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => setError("The file could not be read. Try another image.");
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== "string") {
        setError("The selected file could not be loaded.");
        return;
      }
      const nextImage = new window.Image();
      nextImage.onerror = () => setError("Your browser could not decode this image.");
      nextImage.onload = () => {
        if (nextImage.naturalWidth * nextImage.naturalHeight > 40_000_000) {
          setError("This image has too many pixels to process safely. Please use an image under 40 megapixels.");
          return;
        }
        onImageUpload(nextImage, file.name, dataUrl, file.size);
      };
      nextImage.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }, [onImageUpload]);

  const loadSample = useCallback(() => {
    setError(null);
    fetch(`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/examples/example-ginger-cat.webp`)
      .then((response) => {
        if (!response.ok) throw new Error("sample");
        return response.blob();
      })
      .then((blob) => {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result;
          if (typeof dataUrl !== "string") return;
          const sampleImage = new window.Image();
          sampleImage.onload = () => onImageUpload(sampleImage, "example-ginger-cat.webp", dataUrl, blob.size);
          sampleImage.src = dataUrl;
        };
        reader.readAsDataURL(blob);
      })
      .catch(() => setError("Could not load the sample image. Choose one from your device instead."));
  }, [onImageUpload]);

  const handleInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    loadFile(event.target.files?.[0]);
    // Let the same file be selected again after replacing or clearing it.
    event.target.value = "";
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    loadFile(event.dataTransfer.files?.[0]);
  };

  return (
    <section
      className="relative flex min-h-[460px] flex-1 flex-col overflow-hidden bg-charcoal-900"
      onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) setDragging(false);
      }}
      onDrop={handleDrop}
      aria-label="Image preview workspace"
    >
      <input
        id="pixel-upload-input"
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif,image/*"
        className="sr-only"
        onChange={handleInput}
      />

      {image ? (
      <div className="flex items-center justify-end gap-2 px-4 pt-3 sm:px-6">
        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-charcoal-900/80 p-1 shadow-soft backdrop-blur">
          <button type="button" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl/⌘ Z)" className="glass-btn inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition hover:text-accent-ivory disabled:cursor-not-allowed disabled:opacity-40">
            <Undo2 size={14} /> Undo
          </button>
          <button type="button" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl/⌘ Shift Z)" className="glass-btn inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition hover:text-accent-ivory disabled:cursor-not-allowed disabled:opacity-40">
            <Redo2 size={14} /> Redo
          </button>
        </div>
      </div>
      ) : null}

      {error && (
        <div role="alert" className="mx-4 mt-4 rounded-lg border border-red-400/30 bg-red-950/30 px-4 py-3 text-sm text-red-200 sm:mx-6">
          {error}
        </div>
      )}

        {!image ? (
          <div
            className={`pf-panel relative m-4 flex flex-1 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed p-8 text-center transition duration-200 sm:m-8 ${dragging ? "border-accent-cyan bg-accent-cyan/10 shadow-[0_0_0_4px_rgba(56,199,213,0.12)]" : "border-white/15 bg-gradient-to-b from-charcoal-800/75 to-charcoal-900/60 hover:border-accent-cyan/50 hover:from-charcoal-800/90"}`}
            onClick={() => document.getElementById("pixel-upload-input")?.click()}
          >
            <div aria-hidden="true" className="pointer-events-none absolute h-44 w-44 rounded-full bg-accent-cyan/10 blur-3xl" />
            <span className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-cyan/20 to-accent-emerald/15 text-accent-cyan shadow-[0_12px_32px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.16)]">
              {dragging ? <ImagePlus size={28} /> : <Upload size={27} />}
            </span>
            <h2 className="mb-2 text-xl font-semibold text-accent-ivory sm:text-2xl">Drop an image to start</h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">Start with PNG, JPEG, WebP, GIF, BMP or AVIF · up to 20 MB. Your image stays in this browser.</p>
            <button
              type="button"
              onClick={(event) => { event.stopPropagation(); document.getElementById("pixel-upload-input")?.click(); }}
              className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900 transition hover:brightness-110 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"
            >
              <ImagePlus size={16} /> Choose an image
            </button>
            <button
              type="button"
              onClick={(event) => { event.stopPropagation(); loadSample(); }}
              className="mt-2 text-xs font-medium text-accent-cyan underline-offset-2 hover:underline"
            >
              Try a sample image
            </button>
            <p className="mt-2 text-xs text-muted-foreground">or drag and drop it anywhere in this workspace</p>
          </div>
        ) : (
          <div className="pf-panel flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-4 sm:p-6">
              {comparison ? (
                <div className="grid w-full max-w-5xl grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-6">
                  <figure className="min-w-0 rounded-xl border border-white/5 bg-charcoal-800 p-3 sm:p-4">
                    <figcaption className="mb-3 flex items-center justify-between text-xs font-medium text-muted-foreground">
                      <span>Original</span><span>{image.naturalWidth} × {image.naturalHeight}</span>
                    </figcaption>
                    {/* Uploaded files are decoded locally and never sent to an image host. */}
                    <div className="checkerboard flex items-center justify-center overflow-auto rounded-lg p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image.src} alt="Original uploaded image" className="mx-auto max-h-[48vh] max-w-full object-contain transition-transform" style={{ transform: `scale(${zoom})`, transformOrigin: "center" }} />
                    </div>
                  </figure>
                  <figure className="min-w-0 rounded-xl border border-white/5 bg-charcoal-800 p-3 sm:p-4">
                    <figcaption className="mb-3 flex items-center justify-between text-xs font-medium text-muted-foreground">
                      <span className="text-accent-cyan">Pixel art</span>
                      {rendered && <span>{rendered.width} × {rendered.height}</span>}
                    </figcaption>
                    <div className="checkerboard flex min-h-40 items-center justify-center overflow-auto rounded-lg p-3">
                      <canvas ref={attachVisibleCanvas} width={rendered?.width ?? 1} height={rendered?.height ?? 1} className="pixelated-canvas block max-h-[48vh] max-w-full object-contain transition-transform" style={{ transform: `scale(${zoom})`, transformOrigin: "center" }} aria-label="Pixel art result" />
                    </div>
                  </figure>
                </div>
              ) : view3d && rendered ? (
                <div className="flex min-h-0 w-full self-stretch flex-col">
                  <div className="flex min-h-0 flex-1 flex-col">
                  <SceneErrorBoundary
                    fallback={
                      <div className="flex min-h-64 items-center justify-center rounded-xl border border-white/10 bg-charcoal-800 px-6 text-center text-sm text-muted-foreground">
                        3D view is unavailable on this device — the 2D preview above still works.
                      </div>
                    }
                  >
                    <ThreePixelPreview
                      rendered={rendered}
                      pixelSize={settings.pixelSize}
                      texture={form === "smooth" ? rendered.preview : undefined}
                      depth={form === "smooth" ? depth : null}
                      showFloor
                      onReady={() => { setReadyFor(sceneInputsRef.current); trackEvent("opened_3d"); }}
                    />
                  </SceneErrorBoundary>
                  </div>
                  <p className="mx-auto mt-3 max-w-2xl text-left text-[11px] leading-relaxed text-muted-foreground sm:text-center">
                    {form === "pixel" ? "Pixel blocks rebuild your styled pixels as 3D cubes." : "Smooth solid turns your pixel result into a smooth, solid object."}{" "}
                    {form === "smooth" && depthStatus === "loading"
                      ? depthProgress > 0 && depthProgress < 1
                        ? `Downloading depth model — ${Math.round(depthProgress * 100)}% (one time only, then cached).`
                        : "Estimating depth — the model is running locally on your device."
                      : form === "smooth" && depthStatus === "error"
                        ? "Depth model could not load; the standard relief is used instead."
                        : form === "smooth" && depth
                          ? "AI depth sets each part's thickness."
                          : null}{" "}
                    Drag to rotate · very large grids are simplified · downloads cover PNG, GLB, OBJ and STL
                  </p>
                </div>
              ) : (
                <div className="relative max-h-full max-w-full overflow-auto rounded-xl border border-white/10 bg-charcoal-800 shadow-soft">
                  <div className="checkerboard flex min-h-64 min-w-64 items-center justify-center p-4">
                    <canvas
                      ref={attachVisibleCanvas}
                      width={rendered?.width ?? 1}
                      height={rendered?.height ?? 1}
                      className="pixelated-canvas block max-h-[68vh] max-w-[min(76vw,1100px)] object-contain transition-transform"
                      style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
                      aria-label="Pixel art preview"
                    />
                  </div>
                </div>
              )}
            </div>

            {image && rendered && (
              <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 pl-4 text-[11px] leading-relaxed text-muted-foreground sm:pl-6 ${view3d && !comparison ? "pr-4 pb-4 sm:pr-6" : "pr-4 pb-16 sm:pr-44 sm:pb-4"}`}>
                <span>{image.naturalWidth} × {image.naturalHeight} source image</span>
                {(rendered.width !== image.naturalWidth || rendered.height !== image.naturalHeight) && <>
                  <span aria-hidden="true" className="hidden sm:inline">→</span>
                  <span>{rendered.width} × {rendered.height} processed</span>
                </>}
                <span aria-hidden="true" className="hidden sm:inline">→</span>
                <span>{Math.ceil(rendered.width / rendered.pixelSize)} × {Math.ceil(rendered.height / rendered.pixelSize)} pixel grid ({rendered.pixelSize}px cells)</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span>{settings.palette}</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span>{settings.colorCount} colors</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span>{settings.dithering === "off" ? "No dithering" : settings.dithering === "bayer" ? "Bayer pattern" : "Floyd–Steinberg"}</span>
              </div>
            )}

            {(!view3d || comparison) && (
            <div className="pointer-events-none absolute bottom-4 right-4 z-10 flex items-center gap-1 rounded-xl border border-white/10 bg-charcoal-800/95 p-1 shadow-soft backdrop-blur sm:bottom-6 sm:right-6">
              <button
                type="button"
                onClick={() => setZoom((value) => Math.max(0.5, Math.round((value - 0.1) * 10) / 10))}
                disabled={zoom <= 0.5}
                aria-label="Zoom out"
                className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-charcoal-700 hover:text-accent-ivory active:scale-[0.98] disabled:opacity-40"
              ><Minus size={16} /></button>
              <span className="w-12 text-center font-mono text-[11px] text-muted-foreground" aria-live="polite">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoom((value) => Math.min(2, Math.round((value + 0.1) * 10) / 10))}
                disabled={zoom >= 2}
                aria-label="Zoom in"
                className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-charcoal-700 hover:text-accent-ivory active:scale-[0.98] disabled:opacity-40"
              ><Plus size={16} /></button>
              <span className="mx-1 h-5 w-px bg-white/10" />
              <button
                type="button"
                onClick={() => setZoom(1)}
                aria-label="Reset zoom"
                className="pointer-events-auto flex h-9 items-center justify-center rounded-lg px-2 text-[11px] font-medium text-muted-foreground transition hover:bg-charcoal-700 hover:text-accent-ivory"
              >Fit</button>
            </div>
            )}
          </div>
        )}

      {((processing && image) || (view3d && rendered && !comparison && !sceneReady)) && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-charcoal-900/45 backdrop-blur-[2px]" aria-live="polite">
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-charcoal-800 px-4 py-3 text-sm text-accent-ivory shadow-soft">
            <LoaderCircle className="animate-spin text-accent-cyan" size={18} /> {processing ? "Building pixels…" : "Building 3D…"}
          </div>
        </div>
      )}

      {dragging && image && (
        <div className="pointer-events-none absolute inset-3 z-30 flex items-center justify-center rounded-2xl border-2 border-dashed border-accent-cyan bg-charcoal-900/90 text-lg font-semibold text-accent-cyan">
          Drop to replace the current image
        </div>
      )}
    </section>
  );
}
