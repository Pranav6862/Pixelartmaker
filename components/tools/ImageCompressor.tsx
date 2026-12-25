"use client";

import { countUsage } from "@/lib/usage-counter";
import SaveToTrayButton from "@/components/shared/SaveToTrayButton";
import { useTrayHandoff } from "@/lib/use-tray-handoff";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { AlertCircle, ArrowDownToLine, CheckCircle2, FileImage, LoaderCircle, ShieldCheck, Trash2, Upload, X } from "lucide-react";
import {
  inputMime,
  MAX_BATCH_FILES,
  MAX_FILE_BYTES,
  outputExtension,
  outputLabel,
  reduceImage,
  previewReduceImage,
  supportedOutputMimes,
  type OutputMime,
  type ReductionSettings,
  type ResizeSettings,
} from "@/lib/image-size-reducer";

type Job = {
  id: string;
  file: File;
  previewUrl: string;
  status: "ready" | "working" | "done" | "error";
  error?: string;
  outputUrl?: string;
  outputBytes?: number;
  outputWidth?: number;
  outputHeight?: number;
  outputMime?: OutputMime;
  targetMet?: boolean | null;
  resizedForTarget?: boolean;
  qualityAdjusted?: boolean;
  alreadyOptimized?: boolean;
  previewFailed?: boolean;
  originalWidth?: number;
  originalHeight?: number;
};

type CompressionMode = "quality" | "target";
const SUPPORTED_INPUTS = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/bmp", "image/heic", "image/heif"]);

async function traceImageToSvg(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const source = inputMime(file) === "image/heic" || inputMime(file) === "image/heif"
    ? await (async () => { const convert = (await import("heic2any")).default; const output = await convert({ blob: file, toType: "image/png" }); return Array.isArray(output) ? output[0] : output; })()
    : file;
  const bitmap = await createImageBitmap(source);
  try {
    if (bitmap.width * bitmap.height > 20_000_000) throw new Error("This image is too large to trace as SVG. Use an image under 20 megapixels.");
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Canvas is not available in this browser.");
    context.drawImage(bitmap, 0, 0);
    const tracer = (await import("imagetracerjs")).default;
    const svg = tracer.imagedataToSVG(context.getImageData(0, 0, bitmap.width, bitmap.height), { numberofcolors: 16, pathomit: 8, blurradius: 0, ltres: 1, qtres: 1, scale: 1 });
    return { blob: new Blob([svg], { type: "image/svg+xml" }), width: bitmap.width, height: bitmap.height };
  } finally { bitmap.close(); }
}
const TARGET_PRESETS = [100, 200, 500];
const QUALITY_PRESETS = [
  { label: "Smaller reduction", value: 90, description: "Smaller file size reduction" },
  { label: "Balanced", value: 75, description: "Balanced file size and detail" },
  { label: "Larger reduction", value: 55, description: "Larger file size reduction" },
] as const;
const emptyResize: ResizeSettings = { enabled: false, mode: "dimensions", width: 1200, height: 1200, percent: 80, maintainAspectRatio: true };

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function outputName(name: string, mime: OutputMime, variant: "compress" | "convert" = "compress"): string {
  const base = name.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]/g, "-") || "image";
  return `${base}-${variant === "convert" ? "converted" : "reduced"}.${outputExtension(mime)}`;
}

function sizeChange(original: number, result: number): { percent: number; saved: number; increased: boolean } {
  const change = original > 0 ? (1 - result / original) * 100 : 0;
  return { percent: Math.round(Math.abs(change)), saved: Math.max(0, original - result), increased: change < 0 };
}

function revokeResult(job: Job) {
  if (job.outputUrl) URL.revokeObjectURL(job.outputUrl);
}

export default function ImageCompressor({ compact = false, variant = "compress", headingLevel = "h1", initialTargetKB, initialFormat }: { compact?: boolean; variant?: "compress" | "convert"; headingLevel?: "h1" | "h2"; initialTargetKB?: number; initialFormat?: OutputMime } = {}) {
  const formatSelectId = variant === "convert" ? "convert-format" : "compress-format";
  // The converter page keeps terse copy; the compressor keeps its fuller hints.
  const hint = (convertText: string, compressText: string) => (variant === "convert" ? convertText : compressText);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [availableFormats, setAvailableFormats] = useState<OutputMime[]>([]);
  const [format, setFormat] = useState<OutputMime | null>(initialFormat ?? null);
  const [mode, setMode] = useState<CompressionMode>(initialTargetKB ? "target" : "quality");
  const [quality, setQuality] = useState(variant === "convert" ? 92 : 82);
  const [targetKB, setTargetKB] = useState(initialTargetKB ?? 200);
  const [resize, setResize] = useState<ResizeSettings>(emptyResize);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState("");
  const [activeCount, setActiveCount] = useState(0);
  const handoffRef = useTrayHandoff<HTMLDivElement>((file) => addFiles([file]));
  const [sizeEstimate, setSizeEstimate] = useState<{ input: number; output: number; targetMisses: number } | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [previewResults, setPreviewResults] = useState<Record<string, { url: string; bytes: number; width: number; height: number; targetMet: boolean | null }>>({});
  const jobsRef = useRef<Job[]>([]);
  const mountedRef = useRef(false);
  const busy = jobs.some((job) => job.status === "working");
  const completed = jobs.filter((job) => job.status === "done");
  function downloadAllResults() {
    completed.forEach((job, index) => {
      if (!job.outputUrl || !job.outputMime) return;
      window.setTimeout(() => {
        const anchor = document.createElement("a");
        anchor.href = job.outputUrl!;
        anchor.download = outputName(job.file.name, job.outputMime!, variant);
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      }, index * 150);
    });
  }
  jobsRef.current = jobs;

  useEffect(() => {
    let cancelled = false;
    supportedOutputMimes().then((formats) => {
      if (cancelled) return;
      const choices = variant === "convert" ? [...formats, "image/svg+xml" as OutputMime] : formats;
      setAvailableFormats(choices);
      setFormat(initialFormat && choices.includes(initialFormat) ? initialFormat : formats.includes("image/webp") ? "image/webp" : formats[0] ?? null);
    }).catch(() => {
      if (!cancelled) setNotice("Could not check this browser’s image encoders. Try a current version of Chrome, Safari, Firefox, or Edge.");
    });
    return () => { cancelled = true; };
  }, [variant]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      jobsRef.current.forEach((job) => {
        URL.revokeObjectURL(job.previewUrl);
        revokeResult(job);
      });
    };
  }, []);

  useEffect(() => {
    if (variant !== "compress" || busy || !format) {
      setSizeEstimate(null);
      setEstimating(false);
      return;
    }
    const eligible = jobs.filter((job) => (job.status === "ready" || job.status === "error") && SUPPORTED_INPUTS.has(inputMime(job.file)) && job.file.size <= MAX_FILE_BYTES);
    if (!eligible.length) {
      setSizeEstimate(null);
      setEstimating(false);
      return;
    }
    let cancelled = false;
    setSizeEstimate(null);
    setEstimating(true);
    const timer = window.setTimeout(async () => {
      let input = 0;
      let output = 0;
      let targetMisses = 0;
      try {
        const settings: ReductionSettings = { format, quality, mode, targetKB, resize };
        for (const job of eligible) {
          const result = await previewReduceImage(job.file, settings);
          if (cancelled) return;
          const estimatedBytes = Math.min(job.file.size, result.blob.size * result.estimateScale);
          input += job.file.size;
          output += estimatedBytes;
          if (mode === "target" && result.targetMet === false) targetMisses += 1;
          const url = URL.createObjectURL(result.blob);
          setPreviewResults((current) => {
            const previous = current[job.id];
            if (previous) URL.revokeObjectURL(previous.url);
            return { ...current, [job.id]: { url, bytes: estimatedBytes, width: result.width, height: result.height, targetMet: result.targetMet } };
          });
        }
        if (!cancelled) setSizeEstimate({ input, output, targetMisses });
      } catch {
        if (!cancelled) setSizeEstimate(null);
      } finally {
        if (!cancelled) setEstimating(false);
      }
    }, 450);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [variant, busy, jobs, format, quality, mode, targetKB, resize]);

  function resetFinishedResults() {
    if (busy) return;
    jobs.forEach(revokeResult);
    setJobs((current) => current.map((job) => job.status === "done"
      ? { ...job, status: "ready", outputUrl: undefined, outputBytes: undefined, outputWidth: undefined, outputHeight: undefined, outputMime: undefined, targetMet: undefined, resizedForTarget: undefined, qualityAdjusted: undefined, alreadyOptimized: undefined, error: undefined }
      : job));
  }

  function addFiles(list: FileList | File[]) {
    if (busy) {
      setNotice("Wait for the current batch to finish before adding more images.");
      return;
    }
    const selected = Array.from(list);
    const slots = Math.max(0, MAX_BATCH_FILES - jobs.length);
    const accepted = selected.slice(0, slots);
    if (!accepted.length) {
      setNotice(jobs.length >= MAX_BATCH_FILES ? `This batch is full. Remove a file before adding more (maximum ${MAX_BATCH_FILES}).` : "Choose image files to get started.");
      return;
    }
    const skipped = Math.max(0, selected.length - accepted.length);
    setNotice(skipped ? `Added ${accepted.length}; ${skipped} file(s) skipped because the batch limit is ${MAX_BATCH_FILES}.` : "");
    const additions: Job[] = accepted.map((file) => {
      const mime = inputMime(file);
      const typeError = !SUPPORTED_INPUTS.has(mime) ? "Unsupported format. Choose JPEG, PNG, WebP, AVIF, GIF, or BMP." : undefined;
      const sizeError = file.size > MAX_FILE_BYTES ? "This file is over 20 MB. Try a smaller image to keep processing smooth." : undefined;
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name}-${file.size}`,
        file,
        previewUrl: URL.createObjectURL(file),
        status: typeError || sizeError ? "error" : "ready",
        error: typeError ?? sizeError,
      };
    });
    setJobs((current) => [...current, ...additions]);
  }

  function onChoose(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) addFiles(event.target.files);
    event.target.value = "";
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  function removeJob(job: Job) {
    URL.revokeObjectURL(job.previewUrl);
    revokeResult(job);
    setJobs((current) => current.filter((item) => item.id !== job.id));
  }

  function clearQueue() {
    if (busy) return;
    jobs.forEach((job) => { URL.revokeObjectURL(job.previewUrl); revokeResult(job); });
    setJobs([]);
    setNotice("");
    setSizeEstimate(null);
  }

  function updateFormat(next: OutputMime) {
    if (next === format) return;
    resetFinishedResults();
    setFormat(next);
    if (next === "image/png" || next === "image/bmp") setMode("quality");
  }

  function updateMode(next: CompressionMode) {
    if (next === mode) return;
    resetFinishedResults();
    setMode(next);
  }

  function updateQuality(next: number) {
    resetFinishedResults();
    setQuality(next);
  }

  function updateTarget(next: number) {
    resetFinishedResults();
    setTargetKB(Math.max(5, Math.min(20000, next || 5)));
    if (mode !== "target") setMode("target");
  }

  function updateResize(change: Partial<ResizeSettings>) {
    resetFinishedResults();
    setResize((current) => ({ ...current, ...change }));
  }

  async function processQueue() {
    if (busy || !format) return;
    const pending = jobs.filter((job) => job.status === "ready" || job.status === "error").filter((job) => !job.error || SUPPORTED_INPUTS.has(inputMime(job.file)) && job.file.size <= MAX_FILE_BYTES);
    if (!pending.length) return;
    const settings: ReductionSettings = { format, quality, mode, targetKB, resize };
    let index = 0;
    let succeeded = false;
    for (const job of pending) {
      if (!mountedRef.current) return;
      index += 1;
      setActiveCount(index);
      setJobs((current) => current.map((item) => item.id === job.id ? { ...item, status: "working", error: undefined } : item));
      try {
        const result = format === "image/svg+xml"
          ? { ...(await traceImageToSvg(job.file)), targetMet: null, resizedForTarget: false }
          : await reduceImage(job.file, settings);
        const outputUrl = URL.createObjectURL(result.blob);
        if (!mountedRef.current) { URL.revokeObjectURL(outputUrl); return; }
        succeeded = true;
        setJobs((current) => current.map((item) => {
          if (item.id !== job.id) return item;
          revokeResult(item);
          return { ...item, status: "done", outputUrl, outputBytes: result.blob.size, outputWidth: result.width, outputHeight: result.height, outputMime: format, targetMet: result.targetMet, resizedForTarget: result.resizedForTarget, qualityAdjusted: result.qualityAdjusted, alreadyOptimized: result.alreadyOptimized };
        }));
      } catch (error) {
        if (!mountedRef.current) return;
        setJobs((current) => current.map((item) => item.id === job.id ? { ...item, status: "error", error: error instanceof Error ? error.message : "Could not process this image." } : item));
      }
    }
    if (mountedRef.current) setActiveCount(0);
    if (succeeded) countUsage(variant === "convert" ? "image_conversion" : "image_compression");
  }

  const totalInput = jobs.reduce((sum, job) => sum + job.file.size, 0);
  const totalOutput = completed.reduce((sum, job) => sum + (job.outputBytes ?? 0), 0);
  const canTarget = format === "image/jpeg" || format === "image/webp" || format === "image/avif" || format === "image/gif";
  const pendingCount = jobs.filter((job) => (job.status === "ready" || job.status === "error") && SUPPORTED_INPUTS.has(inputMime(job.file)) && job.file.size <= MAX_FILE_BYTES).length;

  return (
    <div ref={handoffRef} className={`mx-auto max-w-7xl px-4 pb-16 sm:px-6 ${compact ? "pt-8 sm:pt-10" : "pt-28 sm:pt-36"}`}>
      <header className="mx-auto max-w-7xl text-left">
        {headingLevel === "h1" ? <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">{variant === "convert" ? "Convert image formats" : "Reduce image file size"}</h1> : <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">{variant === "convert" ? "Convert image formats" : "Reduce image file size"}</h2>}
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{variant === "convert" ? "Convert HEIC, WebP, PNG, JPG and AVIF in your browser. Create a true traced SVG vector when needed; files stay on your device." : "Choose your quality or target size, compare the result, then download."}</p>
      </header>

      <section aria-label={variant === "convert" ? "Image format converter" : "Image compressor"} aria-busy={busy} className="glass-surface mt-10 rounded-2xl">
        <ol aria-label="Progress" className="flex flex-wrap items-center gap-2 border-b border-white/10 px-5 pb-4 pt-5 text-xs font-medium sm:px-8 xl:px-9">
          {[
            { label: "Add images", state: jobs.length ? "done" : "current" },
            { label: "Adjust settings", state: completed.length > 0 ? "done" : jobs.length ? "current" : "todo" },
            { label: "Download", state: completed.length > 0 ? "current" : "todo" },
          ].map((step, index) => (
            <li key={step.label} aria-current={step.state === "current" ? "step" : undefined} className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 ${step.state === "done" ? "border-accent-emerald/40 bg-accent-emerald/10 text-accent-emerald" : step.state === "current" ? "border-accent-cyan/50 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground"}`}>
              {step.state === "done" ? <CheckCircle2 size={13} aria-hidden="true" /> : <span aria-hidden="true" className="tabular-nums">{index + 1}</span>}
              <span>{step.label}</span>
              <span className="sr-only">{step.state === "done" ? "(done)" : step.state === "current" ? "(current step)" : ""}</span>
            </li>
          ))}
        </ol>
        <div className={`grid ${jobs.length ? "lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start" : "lg:grid-cols-[minmax(22rem,0.9fr)_minmax(0,1.1fr)]"}`}>
          <div className={`min-w-0 p-5 sm:p-8 xl:p-9 ${jobs.length ? "lg:sticky lg:top-20 lg:self-start" : ""}`}>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-accent-ivory"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-cyan/15 text-[10px] text-accent-cyan">1</span><span>{jobs.length ? "Add images" : "Choose images"}</span></div>
            {jobs.length > 0 ? <label className="relative mb-3 flex min-h-12 cursor-pointer items-center justify-between rounded-xl border border-dashed border-white/10 bg-charcoal-900/40 px-4 text-sm text-accent-ivory hover:border-accent-cyan/60"><span>+ Add more images</span><span className="text-xs text-muted-foreground">{jobs.length} / {MAX_BATCH_FILES} queued</span><input type="file" accept=".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,.heic,.heif,image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp,image/heic,image/heif" multiple disabled={busy || jobs.length >= MAX_BATCH_FILES} className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed" onChange={onChoose} aria-label="Add more images" /></label> : <div
              onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={`relative rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-9 ${dragging ? "border-accent-cyan bg-accent-cyan/10" : "border-white/10 bg-charcoal-900/40 hover:border-accent-cyan/60"}`}
            >
              <div className="pointer-events-none mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-cyan/10 text-accent-cyan"><Upload size={22} /></div>
              <h2 className="pointer-events-none mt-4 text-balance text-lg font-semibold text-accent-ivory">{jobs.length ? "Drop more images here" : "Drop images here"}</h2>
              <p className="pointer-events-none mt-1 text-pretty text-xs leading-5 text-muted-foreground">or browse from your device · JPEG, PNG, WebP, AVIF, GIF, BMP</p>
              <span aria-hidden="true" className="pointer-events-none mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900"><FileImage size={16} /> Select images</span>
              <p className="pointer-events-none mt-2 text-[11px] text-muted-foreground">Up to {MAX_BATCH_FILES} images · 20 MB each</p>
              {jobs.length >= MAX_BATCH_FILES && <p className="pointer-events-none mt-1 text-[11px] font-medium text-accent-orange">Batch full · remove an image to add another</p>}
              <input type="file" accept=".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,.heic,.heif,image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp,image/heic,image/heif" multiple disabled={busy} className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 focus-visible:rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan disabled:cursor-not-allowed" onChange={onChoose} aria-label={variant === "convert" ? "Browse images to convert" : "Browse images to compress"} />
            </div>}

            {notice && <p role="status" className="mt-3 flex items-start gap-2 text-xs text-accent-orange"><AlertCircle size={15} className="mt-0.5 shrink-0" />{notice}</p>}

            {jobs.length > 0 && <div className="mt-3 space-y-4 rounded-2xl border border-white/10 bg-charcoal-900/45 p-4 sm:p-5">
              {variant === "convert" && <p className="text-xs leading-5 text-muted-foreground">Pick a format — the original stays unchanged.</p>}
              <div>
                <label htmlFor={formatSelectId} className="text-sm font-semibold text-accent-ivory">Output format</label>
                <select id={formatSelectId} value={format ?? ""} disabled={!availableFormats.length || busy} onChange={(event) => updateFormat(event.target.value as OutputMime)} className="mt-2.5 h-12 w-full rounded-lg border border-white/10 bg-charcoal-800 px-3 text-sm text-accent-ivory outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50">
                  {!format && <option value="">Checking browser support…</option>}
                  {availableFormats.map((mime) => <option key={mime} value={mime}>{outputLabel(mime)}{mime === "image/jpeg" ? " · best compatibility" : mime === "image/png" ? " · transparency" : mime === "image/webp" ? " · recommended" : mime === "image/avif" ? " · smaller files" : mime === "image/bmp" ? " · lossless" : " · still image"}</option>)}
                </select>
                {format === "image/svg+xml" ? <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{hint("Traced to vector shapes; photos may look simplified.", "SVG is created by tracing colors and edges into vector shapes, not by embedding the original bitmap. Photos may look simplified.")}</p> : format === "image/jpeg" ? <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{hint("No transparency — transparent areas become white.", "JPEG does not support transparency; transparent areas become white.")}</p> : format === "image/png" ? <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{hint("Lossless; keeps transparency.", "PNG preserves transparency and uses lossless pixel encoding. It may not shrink much.")}</p> : format === "image/bmp" ? <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{hint("Lossless but large; no transparency.", "BMP is lossless and widely supported, but usually larger. It does not support transparency; transparent areas become white.")}</p> : format === "image/gif" ? <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{hint("Still image; flattened onto white.", "GIF output is a single, palette-based still image; transparency is flattened onto white.")}</p> : <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{hint("Keeps transparency; metadata is stripped.", "Transparency is kept. Metadata such as EXIF is not copied to the output.")}</p>}
              </div>

              {variant === "convert" ? <label className="block text-xs font-medium text-muted-foreground">{format === "image/gif" ? "GIF palette detail" : "Output quality"} <span className="float-right font-semibold text-accent-ivory">{quality}%</span><input aria-label="Converted image quality" type="range" min="30" max="96" value={quality} disabled={busy || !format || format === "image/png" || format === "image/bmp"} onChange={(event) => updateQuality(Number(event.target.value))} className="pf-slider mt-2"/><span className="mt-1 flex justify-between text-[10px]"><span>Smaller file</span><span>Higher quality</span></span>{(format === "image/png" || format === "image/bmp") && <span className="mt-1 block text-[11px]">Lossless — quality does not apply.</span>}</label> : <div>
                {mode === "quality" && format !== "image/png" && format !== "image/bmp" && <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2"><label htmlFor="compress-quality" className="text-xs font-medium text-muted-foreground">Compression quality</label><output htmlFor="compress-quality" className="font-semibold tabular-nums text-xs text-accent-ivory">{quality}%</output></div>
                  <input id="compress-quality" aria-valuetext={`${quality}% quality; higher values keep more detail and produce larger files`} type="range" min="30" max="96" step="1" value={quality} disabled={busy || !format} onChange={(event) => updateQuality(Number(event.target.value))} className="pf-slider mt-1"/>
                  <span className="flex justify-between text-[10px] text-muted-foreground"><span>Smaller file</span><span>Higher quality</span></span>
                  {variant === "compress" && <div role="group" aria-label="Compression quality presets" className="grid grid-cols-3 gap-2 pt-2">{QUALITY_PRESETS.map((preset) => <button key={preset.value} type="button" disabled={busy} aria-label={`${preset.description}, ${preset.value}% quality`} aria-pressed={quality === preset.value} onClick={() => updateQuality(preset.value)} className={`flex min-h-[4.25rem] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-all duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan active:scale-[0.98] disabled:opacity-50 ${quality === preset.value ? "border-accent-cyan/60 bg-accent-cyan/10 text-accent-cyan shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]" : "border-white/10 bg-charcoal-900/40 text-muted-foreground hover:border-accent-cyan/40 hover:bg-charcoal-800/60 hover:text-accent-ivory"}`}><span className="text-balance text-[11px] font-medium leading-tight">{preset.label}</span><span className="text-sm font-semibold tabular-nums leading-none">{preset.value}%</span></button>)}</div>}
                </div>}
                {format === "image/png" && <p className="text-xs leading-5 text-muted-foreground">PNG is lossless, so quality adjustment doesn’t apply. Try WebP for a smaller file.</p>}
                {format === "image/bmp" && <p className="text-xs leading-5 text-muted-foreground">BMP is lossless and uncompressed. Choose WebP or JPEG for smaller files.</p>}
                {format === "image/gif" && <p className="text-xs leading-5 text-muted-foreground">GIF is saved as one still image with a limited color palette.</p>}
                <div className="mt-4 space-y-3 rounded-xl border border-white/10 bg-charcoal-800/55 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="target-output-kb" className="text-sm font-medium leading-snug text-accent-ivory whitespace-nowrap">Target size</label>
                    <div className="flex items-center gap-2">
                      <input id="target-output-kb" aria-label="Target output size in kilobytes" type="number" min="5" max="20000" value={targetKB} disabled={!canTarget || busy} onFocus={() => { if (mode !== "target" && canTarget) updateMode("target"); }} onChange={(event) => updateTarget(Number(event.target.value))} className="h-9 w-24 rounded-lg border border-white/10 bg-charcoal-900/70 px-2.5 text-right text-sm tabular-nums text-accent-ivory disabled:opacity-45 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
                      <span className="text-xs text-muted-foreground">KB</span>
                    </div>
                  </div>
                  <label className="mt-3.5 flex items-start gap-2.5 border-t border-white/10 pt-3 text-xs leading-relaxed text-muted-foreground"><input type="checkbox" checked={mode === "target"} disabled={!canTarget || busy} onChange={(event) => updateMode(event.target.checked ? "target" : "quality")} className="mt-0.5 h-4 w-4 shrink-0 accent-accent-cyan"/><span><span className="block font-medium text-accent-ivory">Apply target to each image</span><span className="block text-[11px] leading-relaxed">We lower quality, then resize if needed.</span></span></label>
                  {mode === "target" && canTarget && <div className="grid grid-cols-3 gap-2">{TARGET_PRESETS.map((preset) => <button key={preset} type="button" disabled={busy} onClick={() => updateTarget(preset)} aria-pressed={targetKB === preset} className={`flex min-h-10 items-center justify-center whitespace-nowrap rounded-full border px-3 text-center text-[11px] font-medium tabular-nums transition ${targetKB === preset ? "border-accent-cyan/60 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground hover:border-accent-cyan/40 hover:text-accent-ivory"}`}>{preset} KB</button>)}</div>}
                  {!canTarget && <p className="text-[11px] text-muted-foreground">Target sizing works with JPEG, WebP, AVIF, or GIF.</p>}
                </div>
              </div>}

              {variant === "compress" && <details className="rounded-xl border border-white/10 bg-charcoal-800/55 p-4">
                <summary className="cursor-pointer text-sm font-medium text-accent-ivory">Resize image <span className="font-normal text-muted-foreground">· optional</span></summary>
                <div className="mt-3 space-y-3">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={resize.enabled} disabled={busy} onChange={(event) => updateResize({ enabled: event.target.checked })} className="h-4 w-4 accent-accent-cyan" /> Change dimensions during compression</label>
                  {resize.enabled && <>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-muted-foreground">Resize by
                        <select value={resize.mode} disabled={busy} onChange={(event) => updateResize({ mode: event.target.value as ResizeSettings["mode"] })} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-charcoal-900 px-2 text-xs text-accent-ivory"><option value="dimensions">Dimensions</option><option value="percent">Percentage</option></select>
                      </label>
                      {resize.mode === "percent" ? <label className="text-[11px] text-muted-foreground">Scale (%)<input type="number" min="1" max="500" value={resize.percent} disabled={busy} onChange={(event) => updateResize({ percent: Number(event.target.value) || 1 })} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-charcoal-900 px-2 text-xs text-accent-ivory" /></label> : <div className="grid grid-cols-2 gap-2">
                        <label className="text-[11px] text-muted-foreground">{resize.widthOnly ? "Target width" : "Max width"}<input type="number" min="1" max="6000" value={resize.width} disabled={busy} onChange={(event) => updateResize({ width: Number(event.target.value) || 1 })} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-charcoal-900 px-2 text-xs text-accent-ivory" /></label>
                        {!resize.widthOnly && <label className="text-[11px] text-muted-foreground">Max height<input type="number" min="1" max="6000" value={resize.height} disabled={busy} onChange={(event) => updateResize({ height: Number(event.target.value) || 1 })} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-charcoal-900 px-2 text-xs text-accent-ivory" /></label>}
                      </div>}
                    </div>
                    {resize.mode === "dimensions" && <div className="space-y-2"><label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={resize.maintainAspectRatio} disabled={busy} onChange={(event) => updateResize({ maintainAspectRatio: event.target.checked, widthOnly: event.target.checked ? resize.widthOnly : false })} className="h-4 w-4 accent-accent-cyan" /> Lock aspect ratio and fit within these bounds</label>{resize.maintainAspectRatio && <label className="ml-6 flex items-start gap-2 text-xs leading-5 text-muted-foreground"><input type="checkbox" checked={Boolean(resize.widthOnly)} disabled={busy} onChange={(event) => updateResize({ widthOnly: event.target.checked })} className="mt-0.5 h-4 w-4 accent-accent-cyan" /><span>Auto-calculate height from width <span className="block text-[11px]">Preserves each image’s proportions; smaller images won’t be enlarged.</span></span></label>}</div>}
                  </>}
                  <p className="text-[11px] leading-4 text-muted-foreground">Browser export removes embedded EXIF metadata. Maximum output edge is 4,096 px.</p>
                </div>
              </details>}

            </div>}

            <div className="mt-5 flex items-start gap-2 rounded-xl bg-accent-emerald/5 p-4 text-xs leading-5 text-muted-foreground"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-accent-emerald" /><span>{hint("Processed in this browser; exports omit metadata.", "Processed in this browser. Exported images omit embedded photo metadata.")}</span></div>
          </div>

          <aside className="min-w-0 border-t border-white/10 bg-charcoal-800/60 p-5 backdrop-blur-md sm:p-8 xl:p-9 lg:border-l lg:border-t-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto pf-thin-scrollbar">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-balance text-xl font-semibold text-accent-ivory">{completed.length > 0 ? "Review and download" : "Image queue"}</h2><p className="mt-1.5 text-pretty text-sm text-muted-foreground">{jobs.length ? `${jobs.length} of ${MAX_BATCH_FILES} · ${formatBytes(totalInput)} selected` : "Select images in the upload panel to see previews and results here."}</p></div>
              <div className="flex flex-wrap items-center justify-end gap-2">{(pendingCount > 0 || busy) && <button type="button" aria-live="polite" disabled={!format || busy || pendingCount === 0} onClick={processQueue} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan disabled:cursor-not-allowed disabled:opacity-45">
                {busy ? <><LoaderCircle size={17} className="animate-spin" /> {variant === "convert" ? "Converting" : "Compressing"} {activeCount} of {jobs.filter((job) => job.status === "ready" || job.status === "error").length}…</> : <>{pendingCount ? `${variant === "convert" ? "Convert" : "Compress"} ${pendingCount} ${pendingCount === 1 ? "image" : "images"}` : jobs.length ? "No images ready" : `Add images to ${variant === "convert" ? "convert" : "compress"}`}</>}
              </button> }{jobs.length > 0 && <button type="button" disabled={busy} onClick={clearQueue} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs font-medium text-muted-foreground transition hover:text-accent-orange disabled:opacity-40"><Trash2 size={14}/> Clear files</button>}{completed.length === 1 && completed[0].outputUrl && <a href={completed[0].outputUrl} download={outputName(completed[0].file.name, completed[0].outputMime!, variant)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"><ArrowDownToLine size={16}/> Download</a>}{completed.length === 1 && completed[0].outputUrl && <SaveToTrayButton getBlob={async () => (await fetch(completed[0].outputUrl!)).blob()} name={outputName(completed[0].file.name, completed[0].outputMime!, variant)} source={variant === "convert" ? "Image converter" : "Image compressor"} />}{completed.length > 1 && <button type="button" onClick={downloadAllResults} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"><ArrowDownToLine size={16}/> Download all ({completed.length})</button>}</div>
            </div>
            {(completed.length > 0 || variant === "compress" && (sizeEstimate !== null || estimating)) && (() => {
              const completedInput = completed.reduce((sum, job) => sum + job.file.size, 0);
              const inputBytes = completed.length > 0 ? completedInput : sizeEstimate?.input ?? totalInput;
              const outputBytes = completed.length > 0 ? totalOutput : sizeEstimate?.output;
              const delta = outputBytes !== undefined ? sizeChange(inputBytes, outputBytes) : null;
              const larger = delta?.increased ?? false;
              const targetMisses = completed.length > 0 ? completed.filter((job) => job.targetMet === false).length : sizeEstimate?.targetMisses ?? 0;
              const targetMissed = mode === "target" && targetMisses > 0;
              return <div aria-live="polite" className={`mt-4 flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm ${larger || targetMissed ? "border-accent-orange/20 bg-accent-orange/5" : "border-accent-emerald/20 bg-accent-emerald/5"}`}>
                <span className="text-muted-foreground">{outputBytes === undefined ? <span className="flex items-center gap-2"><LoaderCircle size={14} className="animate-spin" /> Estimating result…</span> : `${completed.length > 0 ? "Completed" : "Estimated"} ${formatBytes(inputBytes)} → ${formatBytes(outputBytes)}`}</span>
                {delta && <strong className={larger || targetMissed ? "text-accent-orange" : delta.saved === 0 ? "text-muted-foreground" : "text-accent-emerald"}>{targetMissed ? `${targetKB} KB target not met` : delta.increased ? `${delta.percent}% larger` : delta.saved === 0 ? (completed.length > 0 ? "No size change" : "Exact size on Compress") : `${delta.percent}% smaller${completed.length > 0 ? "" : " estimated"}`}</strong>}
                {targetMissed && <p className="basis-full text-xs leading-5 text-accent-orange">{targetMisses} image{targetMisses === 1 ? "" : "s"} still need a higher target, even at 16 px on the long edge. The estimate shows the smallest result found.</p>}
              </div>;
            })()}

            {!jobs.length ? <div className="mt-6 flex min-h-72 flex-col items-center justify-center rounded-2xl border border-white/10 bg-charcoal-800/40 px-5 text-center"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><FileImage size={22} /></div><p className="mt-4 text-sm font-medium text-accent-ivory">Ready when you are</p><p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">Your selected images appear here. Each file gets its own preview, status, and download.</p></div> : (
              <ul className="mt-5 space-y-4">
                {jobs.map((job) => {
                  const delta = job.outputBytes !== undefined ? sizeChange(job.file.size, job.outputBytes) : null;
                  return <li key={job.id} className="min-w-0 rounded-2xl border border-white/10 bg-charcoal-800 p-4 sm:p-5">
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0"><p className="truncate text-sm font-semibold text-accent-ivory" title={job.file.name}>{job.file.name}</p><p className="mt-1 text-[11px] text-muted-foreground">Original · {formatBytes(job.file.size)}{job.file.type ? ` · ${job.file.type.split("/").pop()?.toUpperCase()}` : ""}</p></div>
                      <button type="button" disabled={job.status === "working" || busy} aria-label={`Remove ${job.file.name}`} onClick={() => removeJob(job)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-charcoal-900 hover:text-accent-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan disabled:opacity-40 sm:h-8 sm:w-8"><X size={15} /></button>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="min-w-0">
                        <div className="mb-1 flex justify-between gap-1 text-[10px] font-medium text-muted-foreground"><span>Original</span><span>{formatBytes(job.file.size)}</span></div>
                        <div className="checkerboard flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl">
                          {job.previewFailed ? <div className="flex flex-col items-center gap-1 text-muted-foreground"><FileImage size={18}/><span className="text-[10px]">No preview</span></div> : <img src={job.previewUrl} alt={`Original ${job.file.name}`} onLoad={(event) => { const image = event.currentTarget; setJobs((current) => current.map((item) => item.id === job.id ? { ...item, originalWidth: image.naturalWidth, originalHeight: image.naturalHeight } : item)); }} onError={() => setJobs((current) => current.map((item) => item.id === job.id ? { ...item, previewFailed: true } : item))} className="max-h-full max-w-full object-contain" />}
                        </div>
                        <p className="mt-1 text-[10px] text-muted-foreground">{job.originalWidth ? `${job.originalWidth} × ${job.originalHeight}` : "Dimensions load with preview"}</p>
                      </div>
                      <div className="min-w-0">
                        <div className="mb-1 flex justify-between gap-1 text-[10px] font-medium text-accent-emerald"><span>{job.outputMime ? outputLabel(job.outputMime) : previewResults[job.id] ? "Estimated preview" : "Result"}</span><span>{job.outputBytes ? formatBytes(job.outputBytes) : previewResults[job.id] ? `~${formatBytes(previewResults[job.id].bytes)}` : "—"}</span></div>
                        <div className={`${format === "image/jpeg" || format === "image/bmp" ? "bg-charcoal-900/70" : "checkerboard"} flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl`}>
                          {job.status === "done" && job.outputUrl ? <img key={job.outputUrl} src={job.outputUrl} alt={`Reduced ${job.file.name}`} className="pf-reveal max-h-full max-w-full object-contain" /> : job.status === "working" ? <p className="flex flex-col items-center gap-2 px-2 text-center text-[10px] text-accent-cyan"><LoaderCircle size={17} className="animate-spin"/>Processing…</p> : job.status === "error" ? <p role="alert" className="flex items-start gap-1.5 px-2 text-left text-[10px] leading-4 text-accent-orange"><AlertCircle size={13} className="mt-0.5 shrink-0"/>{job.error}</p> : previewResults[job.id] ? <img src={previewResults[job.id].url} alt={`Estimated result preview for ${job.file.name}`} className="max-h-full max-w-full object-contain" /> : <p className="px-2 text-center text-[10px] leading-4 text-muted-foreground">{hint("Preparing preview…", "Preparing lightweight preview…")}</p>}
                        </div>
                        <p className="mt-1 min-h-4 text-[10px] text-muted-foreground">{job.outputWidth ? `${job.outputWidth} × ${job.outputHeight}` : previewResults[job.id] ? hint("Preview · final encode on Convert", "Preview only · final encode on Compress") : hint("Preparing…", "Preparing preview…")}</p>
                      </div>
                    </div>
                      {job.status !== "done" && mode === "target" && previewResults[job.id]?.targetMet === false && <p className="mt-2 text-[11px] leading-4 text-accent-orange">Can’t reach {targetKB} KB, even at 16 px on the long edge. This estimate shows the smallest result found.</p>}
                      {job.status === "done" && job.outputUrl && <>
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs"><span className={`font-semibold ${job.alreadyOptimized || delta?.increased ? "text-accent-orange" : "text-accent-emerald"}`}>{job.alreadyOptimized ? "Already smaller than a re-encode" : delta?.increased ? `${delta.percent}% larger` : `${delta?.percent ?? 0}% smaller`}</span><span className="ml-1 text-muted-foreground">· {job.alreadyOptimized ? "kept original to avoid a larger file" : job.qualityAdjusted ? "quality lowered to keep output smaller" : `saved ${formatBytes(delta?.saved ?? 0)}`}</span></div>
                        {completed.length > 1 && <a href={job.outputUrl} download={outputName(job.file.name, job.outputMime!, variant)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-accent-cyan px-3 text-xs font-semibold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan sm:min-h-10"><ArrowDownToLine size={13} /> Download</a>}<SaveToTrayButton compact getBlob={async () => (await fetch(job.outputUrl!)).blob()} name={outputName(job.file.name, job.outputMime!, variant)} source={variant === "convert" ? "Image converter" : "Image compressor"} />
                      </div>
                      {job.targetMet === false && <p className="mt-2 text-[11px] leading-4 text-accent-orange">Couldn’t meet {targetKB} KB without shrinking below 16 px on the long edge. This is the smallest tested result.</p>}
                      {job.resizedForTarget && <p className="mt-1 text-[11px] text-muted-foreground">Dimensions were reduced to meet the target; aspect ratio preserved.</p>}
                    </>}
                  </li>;
                })}
              </ul>
            )}
            {completed.length > 1 && <p className="mt-3 text-[11px] leading-4 text-muted-foreground">Download all saves each result separately. Your browser may ask you to allow multiple downloads.</p>}
          </aside>
        </div>
      </section>

    </div>
  );
}
