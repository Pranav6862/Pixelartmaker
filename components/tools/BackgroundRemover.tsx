"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, Eraser, FileImage, LoaderCircle, RotateCcw, Sparkles, Upload, Zap } from "lucide-react";
import type { Config as ImgLyConfig } from "@imgly/background-removal";

type Engine = "fast" | "ai";
type AiStage = "prepare" | "download" | "segment";

function formatMb(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / (1024 * 1024)))} MB`;
}

export default function BackgroundRemover({ headingLevel = "h1" }: { headingLevel?: "h1" | "h2" }) {
  const [sourceUrl, setSourceUrl] = useState("");
  const [resultUrl, setResultUrl] = useState("");
  const [fileName, setFileName] = useState("image");
  const [busy, setBusy] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dragging, setDragging] = useState(false);
  const [engine, setEngine] = useState<Engine>("fast");
  const [aiStage, setAiStage] = useState<AiStage | null>(null);
  const [aiProgress, setAiProgress] = useState<{ current: number; total: number } | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const fileRef = useRef<File | null>(null);
  const urls = useRef({ source: "", result: "" });
  const selection = useRef(0);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (urls.current.source) URL.revokeObjectURL(urls.current.source);
      if (urls.current.result) URL.revokeObjectURL(urls.current.result);
    };
  }, []);

  function choose(file: File) {
    if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024) {
      setError("Choose an image file smaller than 20 MB.");
      return;
    }
    selection.current += 1;
    if (urls.current.source) URL.revokeObjectURL(urls.current.source);
    if (urls.current.result) URL.revokeObjectURL(urls.current.result);
    const url = URL.createObjectURL(file);
    urls.current = { source: url, result: "" };
    fileRef.current = file;
    setSourceUrl(url);
    setImageReady(false);
    setResultUrl("");
    setFileName(file.name.replace(/\.[^.]+$/, "") || "image");
    setError("");
    setNotice("");
    setBusy(false);
    setAiStage(null);
    setAiProgress(null);
  }

  // Support Ctrl+V / Cmd+V image paste as advertised in the drop zone.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            choose(file);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  async function removeBackground() {
    const image = imageRef.current;
    if (!image || !sourceUrl || busy) return;
    const requestId = selection.current;
    setBusy(true);
    setError("");
    setNotice("");
    setAiStage(engine === "ai" ? "prepare" : null);
    setAiProgress(null);
    try {
      const { naturalWidth, naturalHeight } = image;
      if (naturalWidth * naturalHeight > 40_000_000) {
        throw new Error("This image has too many pixels to process safely. Resize it to 40 megapixels or less, then try again.");
      }
      let blob: Blob;
      if (engine === "ai") {
        // High quality: on-device neural segmentation (ISNet). The model and
        // runtime files download once and are cached; the image never uploads.
        const file = fileRef.current;
        if (!file) throw new Error("Add an image first, then run the cutout again.");
        const { removeBackground: removeBackgroundAi } = await import("@imgly/background-removal");
        const config: ImgLyConfig = {
          model: "isnet_fp16",
          output: { format: "image/png" },
          progress: (key: string, current: number, total: number) => {
            if (!mounted.current || requestId !== selection.current) return;
            setAiProgress({ current, total });
            if (total > 0 && current >= total && key.toLowerCase().includes("onnx")) {
              setAiStage("segment");
            } else {
              setAiStage((stage) => (stage === "segment" ? stage : "download"));
            }
          },
        };
        try {
          blob = await removeBackgroundAi(file, { ...config, device: "gpu" });
        } catch {
          // WebGPU can fail after detection; the CPU path is equally accurate.
          blob = await removeBackgroundAi(file, { ...config, device: "cpu" });
        }
      } else {
        // Fast: the existing classical color-and-edge cutout, unchanged.
        const { keyOutBackground } = await import("@/lib/background");
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        if (!mounted.current || requestId !== selection.current || !imageRef.current) return;
        // Keep the hard-masked edge band narrow here so subjects near the frame
        // are less likely to be clipped; editor behavior keeps the existing default.
        const canvas = keyOutBackground(imageRef.current, { borderBandRatio: 0.025, subjectSeedRatio: 0.1 });
        const fastBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (!fastBlob) throw new Error("This browser could not export the transparent PNG.");
        blob = fastBlob;
      }
      if (!mounted.current || requestId !== selection.current) return;
      if (urls.current.result) URL.revokeObjectURL(urls.current.result);
      const url = URL.createObjectURL(blob);
      urls.current.result = url;
      setResultUrl(url);
      setNotice(engine === "ai"
        ? "AI cutout is complete. Inspect the edges before downloading."
        : "Background removal is complete. For cleaner edges on hair and busy scenes, switch to High quality.");
    } catch (caught) {
      if (mounted.current && requestId === selection.current) {
        const fallback = engine === "ai"
          ? "The AI cutout failed. Check your connection for the one-time model download, or try Fast mode."
          : "Could not remove the background from this image.";
        setError(caught instanceof Error && caught.message ? caught.message : fallback);
      }
    } finally {
      if (mounted.current && requestId === selection.current) {
        setBusy(false);
        setAiStage(null);
        setAiProgress(null);
      }
    }
  }

  function reset() {
    selection.current += 1;
    if (urls.current.source) URL.revokeObjectURL(urls.current.source);
    if (urls.current.result) URL.revokeObjectURL(urls.current.result);
    urls.current = { source: "", result: "" };
    fileRef.current = null;
    setSourceUrl(""); setResultUrl(""); setImageReady(false); setBusy(false); setError(""); setNotice("");
    setAiStage(null); setAiProgress(null);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <header className="mx-auto max-w-7xl pt-8 text-left">
        {headingLevel === "h1" ? (
          <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Remove image background</h1>
        ) : (
          <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">Remove image background</h2>
        )}
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Make a transparent PNG cutout, privately in your browser.</p>
        <ol aria-label="Progress" className="mt-5 flex flex-wrap items-center gap-2 text-xs font-medium">
          {[
            { label: "Add image", state: sourceUrl ? "done" : "current" },
            { label: "Remove background", state: resultUrl ? "done" : sourceUrl ? "current" : "todo" },
            { label: "Download PNG", state: resultUrl ? "current" : "todo" },
          ].map((step, index) => (
            <li key={step.label} aria-current={step.state === "current" ? "step" : undefined} className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 ${step.state === "done" ? "border-accent-emerald/40 bg-accent-emerald/10 text-accent-emerald" : step.state === "current" ? "border-accent-cyan/50 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground"}`}>
              {step.state === "done" ? <CheckCircle2 size={13} aria-hidden="true" /> : <span aria-hidden="true" className="tabular-nums">{index + 1}</span>}
              <span>{step.label}</span>
              <span className="sr-only">{step.state === "done" ? "(done)" : step.state === "current" ? "(current step)" : ""}</span>
            </li>
          ))}
        </ol>
      </header>

      <section aria-label="Background removal tool" className="mt-7 rounded-2xl border border-white/10 bg-charcoal-800/70 p-4 shadow-soft backdrop-blur-md sm:p-6">
        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col rounded-xl border border-white/10 bg-charcoal-900/50 p-4 sm:p-5">
            <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-accent-ivory">Your image</h3>
              <div className="flex items-center gap-2">
                {sourceUrl && imageReady && <span className="text-xs text-muted-foreground">{imageRef.current?.naturalWidth} × {imageRef.current?.naturalHeight}</span>}
                {sourceUrl && (
                  <>
                    <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-xs font-medium text-muted-foreground transition hover:text-accent-ivory focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-cyan">
                      <Upload size={14} aria-hidden="true" /> Replace
                      <input className="sr-only" type="file" accept="image/*" onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) choose(file); }} />
                    </label>
                    <button type="button" onClick={reset} aria-label="Clear selected image" className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-white/10 text-muted-foreground transition hover:text-accent-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"><RotateCcw size={14}/></button>
                  </>
                )}
              </div>
            </div>

            {sourceUrl ? (
              <div className="flex min-h-56 flex-1 items-center justify-center rounded-lg border border-white/10 bg-charcoal-900 p-3 sm:min-h-72">
                <img ref={imageRef} src={sourceUrl} onLoad={() => setImageReady(true)} onError={() => setError("This image could not be opened in your browser.")} alt="Original image selected for background removal" className="max-h-64 max-w-full object-contain" />
              </div>
            ) : (
              <label
                onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => { event.preventDefault(); setDragging(false); const file = event.dataTransfer.files[0]; if (file) choose(file); }}
                className={`flex min-h-56 flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 text-center transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-cyan sm:min-h-72 ${dragging ? "border-accent-cyan bg-accent-cyan/10" : "border-white/15 hover:border-accent-cyan/50 hover:bg-accent-cyan/[0.03]"}`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><Upload size={20} aria-hidden="true" /></span>
                <span className="text-sm font-semibold text-accent-ivory">{dragging ? "Drop image here" : "Drop an image here or click to browse"}</span>
                <span className="text-xs text-muted-foreground">PNG, JPG, WebP · max 20 MB · Ctrl+V to paste</span>
                <input className="sr-only" type="file" accept="image/*" onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) choose(file); }} />
              </label>
            )}

            <div className="mt-4">
              <div role="radiogroup" aria-label="Removal method" className="grid grid-cols-2 gap-2">
                {([
                  { id: "fast" as const, label: "Fast", icon: Zap, caption: "Instant · color cutout" },
                  { id: "ai" as const, label: "High quality", icon: Sparkles, caption: "AI · best edges" },
                ]).map(({ id, label, icon: Icon, caption }) => {
                  const selected = engine === id;
                  return (
                    <button key={id} type="button" role="radio" aria-checked={selected} disabled={busy} onClick={() => setEngine(id)}
                      className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg border px-2 py-2 text-center transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan disabled:cursor-not-allowed disabled:opacity-60 ${selected ? "border-white/10 bg-charcoal-700 text-accent-ivory shadow-sm" : "border-white/10 text-muted-foreground hover:bg-white/[0.03] hover:text-accent-ivory"}`}>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold"><Icon size={13} aria-hidden="true" />{label}</span>
                      <span className="text-[10px] leading-3 text-muted-foreground">{caption}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                {engine === "fast"
                  ? "Instant local cutout from colors and edges. Best on simple, clean backgrounds."
                  : "AI subject detection for hair, fine edges, and busy scenes. The first run downloads the AI model (about 80 MB); your browser caches it after that."}
              </p>
            </div>

            <button type="button" onClick={removeBackground} disabled={busy || !imageReady} aria-busy={busy} className={`mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${busy || !imageReady ? "cursor-not-allowed border border-white/10 bg-white/5 font-medium text-muted-foreground opacity-70" : "bg-accent-cyan font-bold text-charcoal-900 hover:brightness-110 active:scale-[0.99]"}`}>
              {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Eraser size={16} aria-hidden="true" />}{busy ? (engine === "ai" && aiStage === "download" ? "Downloading AI model…" : "Removing background…") : "Remove background"}
            </button>
            {busy && engine === "ai" && (() => {
              const width = aiStage === "prepare" ? 6 : aiStage === "segment" ? 94 : aiProgress && aiProgress.total > 0 ? 8 + Math.round((84 * aiProgress.current) / aiProgress.total) : 30;
              const status = aiStage === "download" && aiProgress && aiProgress.total > 0
                ? `Downloading AI model · ${formatMb(aiProgress.current)} / ${formatMb(aiProgress.total)}`
                : aiStage === "segment" ? "Cutting out the subject…" : "Preparing the AI engine…";
              return (
                <div role="status" aria-live="polite" className="mt-3">
                  <div className="h-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-accent-cyan/70 transition-all duration-300" style={{ width: `${width}%` }} />
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">{status}</p>
                </div>
              );
            })()}
          </div>

          <div className="flex min-w-0 flex-col rounded-xl border border-white/10 bg-charcoal-900/50 p-4 sm:p-5">
            <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-accent-ivory">Transparent result</h3>
              {resultUrl && <span className="text-xs text-accent-emerald">Ready to download</span>}
            </div>
            <div className="checkerboard flex min-h-72 flex-1 flex-col items-center justify-center rounded-lg border border-white/10 p-4 text-center">
              {resultUrl ? (
                <>
                  <img key={resultUrl} src={resultUrl} alt="Background-removed transparent PNG preview" className="pf-reveal max-h-64 max-w-full object-contain" />
                  <a href={resultUrl} download={`${fileName}-no-background.png`} className="mt-4 inline-flex min-h-11 w-full max-w-xs items-center justify-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"><Download size={16} aria-hidden="true" />Download PNG</a>
                  <p className="mt-2 text-[11px] text-muted-foreground">Saved as {fileName}-no-background.png</p>
                </>
              ) : (
                <>
                  <FileImage size={24} className="text-muted-foreground opacity-70" />
                  <p className="mt-2 max-w-xs text-xs leading-5 text-muted-foreground">{sourceUrl ? "Click Remove background to create your transparent cutout here." : "Add an image, then your transparent cutout appears here."}</p>
                </>
              )}
              {notice && <p role="status" className="mt-3 text-xs text-accent-emerald">{notice}</p>}
              {error && <p role="alert" className="mt-3 text-xs text-red-400">{error}</p>}
            </div>
            <details className="mt-4 border-t border-white/10 pt-3 text-xs text-muted-foreground">
              <summary className="cursor-pointer rounded font-medium text-muted-foreground transition hover:text-accent-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan">About the result</summary>
              <p className="mt-2 leading-5">Both methods run locally in your browser. Fast estimates the subject from image colors and edges — simple, contrasting backgrounds work best. High quality runs a neural segmentation model on your device for cleaner edges on hair, fine details, and busy scenes; its model files download once from the model host and are cached afterwards. In both modes your image stays on your device. Complex scenes may still need touch-up in another editor.</p>
            </details>
          </div>
        </div>
      </section>
      <p className="mt-4 text-center text-xs text-muted-foreground">Files stay on your device; processing is done locally in your browser.</p>
    </div>
  );
}
