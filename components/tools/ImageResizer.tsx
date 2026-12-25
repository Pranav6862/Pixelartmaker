"use client";

import { countUsage } from "@/lib/usage-counter";
import SaveToTrayButton from "@/components/shared/SaveToTrayButton";
import { useTrayHandoff } from "@/lib/use-tray-handoff";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { AlertCircle, ArrowDownToLine, CheckCircle2, FileImage, LoaderCircle, Trash2, Upload, X } from "lucide-react";
import {
  inputMime, MAX_BATCH_FILES, MAX_FILE_BYTES, outputExtension, outputLabel,
  previewReduceImage, reduceImage, resizedDimensions, supportedOutputMimes, type OutputMime, type ResizeSettings,
} from "@/lib/image-size-reducer";

type ResizeJob = {
  id: string;
  file: File;
  previewUrl: string;
  status: "ready" | "working" | "done" | "error";
  error?: string;
  outputUrl?: string;
  outputBytes?: number;
  originalWidth?: number;
  originalHeight?: number;
  outputWidth?: number;
  outputHeight?: number;
  outputMime?: OutputMime;
  targetMet?: boolean | null;
  previewFailed?: boolean;
};

const SUPPORTED_INPUTS = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/bmp"]);
const defaultResize: ResizeSettings = { enabled: true, mode: "percent", width: 1200, height: 1200, percent: 80, maintainAspectRatio: true };

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function nameFor(file: string, mime: OutputMime): string {
  return `${file.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]/g, "-") || "image"}-resized.${outputExtension(mime)}`;
}

function sizeChange(original: number, output: number) {
  const delta = original > 0 ? (1 - output / original) * 100 : 0;
  return { percent: Math.round(Math.abs(delta)), larger: delta < 0 };
}

type SizePreset = { id: string; label: string; kind: "percent" | "dimensions"; percent?: number; width?: number; height?: number; fit?: "pad"; note?: string };
const SIZE_PRESETS: SizePreset[] = [
  { id: "scale-25", label: "25%", kind: "percent", percent: 25 },
  { id: "scale-50", label: "50%", kind: "percent", percent: 50 },
  { id: "scale-80", label: "80%", kind: "percent", percent: 80 },
  { id: "hd", label: "HD 1280 × 720", kind: "dimensions", width: 1280, height: 720 },
  { id: "fhd", label: "Full HD 1920 × 1080", kind: "dimensions", width: 1920, height: 1080 },
  { id: "square", label: "Square 1080 × 1080", kind: "dimensions", width: 1080, height: 1080 },
  { id: "profile", label: "Profile 400 × 400", kind: "dimensions", width: 400, height: 400 },
  { id: "passport", label: "Passport 413 × 531", kind: "dimensions", width: 413, height: 531, fit: "pad", note: "3.5 × 4.5 cm at 300 DPI — the common passport-photo size. For the exact photo.jpg file name forms expect, use the photo & signature resizer." },
  { id: "exam-photo", label: "Exam photo 550 × 550", kind: "dimensions", width: 550, height: 550, fit: "pad", note: "Matches the common exam-form minimum (e.g. UPSC CSE 2026: 550–1000 px, 20–200 KB). Always verify your form's notification." },
  { id: "exam-signature", label: "Signature 350 × 350", kind: "dimensions", width: 350, height: 350, fit: "pad", note: "The usual signature scan size (e.g. UPSC: 350–500 px per side). For the exact signature.jpg file name, use the photo & signature resizer." },
];

export default function ImageResizer({ compact = false, headingLevel = "h1" }: { compact?: boolean; headingLevel?: "h1" | "h2" } = {}) {
  const [jobs, setJobs] = useState<ResizeJob[]>([]);
  const [formats, setFormats] = useState<OutputMime[]>([]);
  const [format, setFormat] = useState<OutputMime | null>(null);
  const [resize, setResize] = useState<ResizeSettings>(defaultResize);
  const [quality, setQuality] = useState(90);
  const [preset, setPreset] = useState("scale-80");
  const [estimate, setEstimate] = useState<{ name: string; width: number; height: number; bytes: number; met: boolean | null } | null>(null);
  const [targetSize, setTargetSize] = useState("");
  const [targetUnit, setTargetUnit] = useState<"KB" | "MB">("KB");
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState("");
  const jobsRef = useRef<ResizeJob[]>([]);
  const mountedRef = useRef(false);
  const busy = jobs.some((job) => job.status === "working");
  const finished = jobs.filter((job) => job.status === "done");
  jobsRef.current = jobs;

  useEffect(() => {
    let cancelled = false;
    supportedOutputMimes().then((available) => {
      if (cancelled) return;
      setFormats(available);
      setFormat(available.includes("image/webp") ? "image/webp" : available[0] ?? null);
    }).catch(() => { if (!cancelled) setNotice("Could not detect image formats supported by this browser."); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      jobsRef.current.forEach((job) => {
        URL.revokeObjectURL(job.previewUrl);
        if (job.outputUrl) URL.revokeObjectURL(job.outputUrl);
      });
    };
  }, []);

  // Debounced, honest size estimate for the first queued image — the live
  // readout technique from the photo & signature resizer.
  const firstReady = jobs.find((job) => job.status === "ready" && SUPPORTED_INPUTS.has(inputMime(job.file)) && job.file.size <= MAX_FILE_BYTES) ?? null;
  const firstReadyId = firstReady?.id ?? "";
  function clearResults() {
    if (busy) return;
    jobs.forEach((job) => { if (job.outputUrl) URL.revokeObjectURL(job.outputUrl); });
    setJobs((current) => current.map((job) => job.status === "done"
      ? { ...job, status: "ready", outputUrl: undefined, outputBytes: undefined, outputWidth: undefined, outputHeight: undefined, outputMime: undefined, error: undefined }
      : job));
  }

  function applyPreset(id: string) {
    const item = SIZE_PRESETS.find((entry) => entry.id === id);
    if (!item) return;
    clearResults();
    setPreset(id);
    if (item.kind === "percent") {
      setResize((current) => ({ ...current, mode: "percent", percent: item.percent ?? current.percent }));
    } else {
      setResize((current) => ({
        ...current,
        mode: "dimensions",
        width: item.width ?? current.width,
        height: item.height ?? current.height,
        widthOnly: false,
        ...(item.fit ? { fit: item.fit, maintainAspectRatio: true } : {}),
      }));
    }
  }

  function editSize() {
    clearResults();
    setPreset("custom");
  }

  function addFiles(list: FileList | File[]) {
    if (busy) { setNotice("Wait for the current resize batch to finish first."); return; }
    const selected = Array.from(list);
    const slots = Math.max(0, MAX_BATCH_FILES - jobs.length);
    const batch = selected.slice(0, slots);
    if (!batch.length) { setNotice(`The batch is full. Remove a file before adding more (maximum ${MAX_BATCH_FILES}).`); return; }
    const skipped = selected.length - batch.length;
    setNotice(skipped ? `${skipped} file(s) skipped because the batch limit is ${MAX_BATCH_FILES}.` : "");
    setJobs((current) => [...current, ...batch.map((file) => {
      const mime = inputMime(file);
      const error = !SUPPORTED_INPUTS.has(mime)
        ? "Unsupported format. Choose JPEG, PNG, WebP, AVIF, GIF, or BMP."
        : file.size > MAX_FILE_BYTES ? "This file is over the 20 MB limit." : undefined;
      return { id: `${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name}-${file.size}`, file, previewUrl: URL.createObjectURL(file), status: error ? "error" as const : "ready" as const, error };
    })]);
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

  function remove(job: ResizeJob) {
    URL.revokeObjectURL(job.previewUrl);
    if (job.outputUrl) URL.revokeObjectURL(job.outputUrl);
    setJobs((current) => current.filter((item) => item.id !== job.id));
  }

  function clearQueue() {
    if (busy) return;
    jobs.forEach((job) => { URL.revokeObjectURL(job.previewUrl); if (job.outputUrl) URL.revokeObjectURL(job.outputUrl); });
    setJobs([]);
    setNotice("");
  }

  async function resizeBatch() {
    if (busy || !format) return;
    const pending = jobs.filter((job) => (job.status === "ready" || job.status === "error") && SUPPORTED_INPUTS.has(inputMime(job.file)) && job.file.size <= MAX_FILE_BYTES);
    let succeeded = false;
    for (const job of pending) {
      if (!mountedRef.current) return;
      setJobs((current) => current.map((item) => item.id === job.id ? { ...item, status: "working", error: undefined } : item));
      try {
        const targetKB = targetSize.trim() ? Number(targetSize) * (targetUnit === "MB" ? 1024 : 1) : 0;
        const result = await reduceImage(job.file, { format, quality, mode: targetKB > 0 ? "target" : "quality", targetKB: targetKB || 200, resize, minimumTargetQuality: 0.65, preserveTargetDimensions: true });
        const outputUrl = URL.createObjectURL(result.blob);
        if (!mountedRef.current) { URL.revokeObjectURL(outputUrl); return; }
        succeeded = true;
        setJobs((current) => current.map((item) => {
          if (item.id !== job.id) return item;
          if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
          return { ...item, status: "done", outputUrl, outputBytes: result.blob.size, outputWidth: result.width, outputHeight: result.height, outputMime: format, targetMet: result.targetMet };
        }));
      } catch (error) {
        if (!mountedRef.current) return;
        setJobs((current) => current.map((item) => item.id === job.id ? { ...item, status: "error", error: error instanceof Error ? error.message : "Could not resize this image." } : item));
      }
    }
    if (succeeded) countUsage("image_resize");
  }

  function downloadAll() {
    finished.forEach((job, index) => {
      if (!job.outputUrl || !job.outputMime) return;
      window.setTimeout(() => {
        const anchor = document.createElement("a");
        anchor.href = job.outputUrl!;
        anchor.download = nameFor(job.file.name, job.outputMime!);
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      }, index * 250);
    });
  }

  const totalInput = jobs.reduce((sum, job) => sum + job.file.size, 0);
  const pendingCount = jobs.filter((job) => (job.status === "ready" || job.status === "error") && SUPPORTED_INPUTS.has(inputMime(job.file)) && job.file.size <= MAX_FILE_BYTES).length;
  const targetNumber = targetSize.trim() ? Number(targetSize) : null;
  const targetError = targetSize.trim() && (!Number.isFinite(targetNumber) || (targetNumber ?? 0) <= 0 || (targetNumber ?? 0) * (targetUnit === "MB" ? 1024 : 1) < 5 || (targetNumber ?? Infinity) > (targetUnit === "MB" ? 20 : 20480))
    ? `Enter a target between ${targetUnit === "MB" ? "0.005" : "5"} KB and 20 MB.` : "";

  useEffect(() => {
    if (!firstReadyId || !format || targetError) { setEstimate(null); return; }
    let cancelled = false;
    const handle = window.setTimeout(async () => {
      const job = jobsRef.current.find((item) => item.id === firstReadyId);
      if (!job) return;
      try {
        const targetKB = targetSize.trim() ? Number(targetSize) * (targetUnit === "MB" ? 1024 : 1) : 0;
        const result = await previewReduceImage(job.file, { format, quality, mode: targetKB > 0 ? "target" : "quality", targetKB: targetKB || 200, resize, minimumTargetQuality: 0.65, preserveTargetDimensions: true }, 384);
        if (cancelled) return;
        setEstimate({ name: job.file.name, width: result.width, height: result.height, bytes: Math.max(1, Math.round(result.blob.size * (result.estimateScale ?? 1))), met: result.targetMet });
      } catch {
        if (!cancelled) setEstimate(null);
      }
    }, 250);
    return () => { cancelled = true; window.clearTimeout(handle); };
  }, [firstReadyId, format, quality, resize, targetSize, targetUnit, targetError]);

  const handoffRef = useTrayHandoff<HTMLDivElement>((file) => addFiles([file]));

  return (
    <div ref={handoffRef} className={`mx-auto max-w-7xl px-4 pb-16 sm:px-6 ${compact ? "pt-8 sm:pt-10" : "pt-28 sm:pt-36"}`}>
      <header className="mx-auto max-w-7xl text-left">
        {headingLevel === "h1" ? <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Resize images online</h1> : <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">Resize images online</h2>}
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Set exact dimensions or resize by percentage, then compare the output before downloading.</p>
      </header>

      <section aria-label="Image resizer" className="glass-surface mt-10 rounded-2xl border border-border">
        <ol aria-label="Progress" className="flex flex-wrap items-center gap-2 border-b border-white/10 px-5 pb-4 pt-5 text-xs font-medium sm:px-8 xl:px-9">
          {[
            { label: "Add images", state: jobs.length ? "done" : "current" },
            { label: "Set size", state: finished.length > 0 ? "done" : jobs.length ? "current" : "todo" },
            { label: "Download", state: finished.length > 0 ? "current" : "todo" },
          ].map((step, index) => (
            <li key={step.label} aria-current={step.state === "current" ? "step" : undefined} className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 ${step.state === "done" ? "border-accent-emerald/40 bg-accent-emerald/10 text-accent-emerald" : step.state === "current" ? "border-accent-cyan/50 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground"}`}>
              {step.state === "done" ? <CheckCircle2 size={13} aria-hidden="true" /> : <span aria-hidden="true" className="tabular-nums">{index + 1}</span>}
              <span>{step.label}</span>
              <span className="sr-only">{step.state === "done" ? "(done)" : step.state === "current" ? "(current step)" : ""}</span>
            </li>
          ))}
        </ol>
        <div className={`grid ${jobs.length ? "lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start" : "lg:grid-cols-[minmax(22rem,0.9fr)_minmax(0,1.1fr)]"}`}>
          <div className={`min-w-0 p-5 sm:p-8 xl:p-9 ${jobs.length ? "lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100vh-5rem)] lg:flex-col lg:overflow-hidden" : ""}`}>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-accent-ivory"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-cyan/15 text-[10px] text-accent-cyan">1</span><span>{jobs.length ? "Add images" : "Choose images"}</span></div>
            {jobs.length > 0 ? <label className="relative mb-3 flex min-h-12 cursor-pointer items-center justify-between rounded-xl border border-dashed border-border bg-charcoal-900/40 px-4 text-sm text-accent-ivory hover:border-accent-cyan/60"><span>+ Add more images</span><span className="text-xs text-muted-foreground">{jobs.length} / {MAX_BATCH_FILES} queued</span><input type="file" accept=".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp" multiple disabled={busy || jobs.length >= MAX_BATCH_FILES} onChange={onChoose} aria-label="Add more images to resize" className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"/></label> : <div onDragOver={(event) => { event.preventDefault(); if (!busy) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop} className={`relative rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-9 ${dragging ? "border-accent-cyan bg-accent-cyan/10" : "border-border bg-charcoal-900/40 hover:border-accent-cyan/60"}`}>
              <div className="pointer-events-none mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-cyan/10 text-accent-cyan"><Upload size={22}/></div>
              <h2 className="pointer-events-none mt-4 text-balance text-lg font-semibold text-accent-ivory">{jobs.length ? "Drop more images here" : "Drop images here"}</h2>
              <p className="pointer-events-none mt-1 text-pretty text-xs leading-5 text-muted-foreground">or browse from your device · JPEG, PNG, WebP, AVIF, GIF, BMP</p>
              <span aria-hidden="true" className="pointer-events-none mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900"><FileImage size={16}/> Select images</span>
              <p className="pointer-events-none mt-2 text-[11px] text-muted-foreground">Up to {MAX_BATCH_FILES} images · 20 MB each</p>
              {jobs.length >= MAX_BATCH_FILES && <p className="pointer-events-none mt-1 text-[11px] font-medium text-accent-orange">Batch full · remove an image to add another</p>}
              <input type="file" accept=".jpg,.jpeg,.png,.webp,.avif,.gif,.bmp,image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp" multiple disabled={busy} onChange={onChoose} aria-label="Browse images to resize" className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 focus-visible:rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan" />
            </div>}
            {notice && <p role="status" className="mt-3 flex items-start gap-2 text-xs text-accent-orange"><AlertCircle size={15} className="mt-0.5 shrink-0"/>{notice}</p>}

            {jobs.length > 0 && <div className="mt-3 min-h-0 space-y-3 rounded-2xl border border-border bg-charcoal-900/35 p-4 sm:p-5 lg:flex-1 lg:overflow-y-auto pf-thin-scrollbar overscroll-contain">
              <div className="flex items-center gap-2 text-xs font-semibold text-accent-ivory"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-cyan/15 text-[10px] text-accent-cyan">2</span><h2>Configure resize</h2></div>
              <div>
                <span className="block text-xs font-medium text-muted-foreground">Quick presets</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {SIZE_PRESETS.map((item) => (
                    <button key={item.id} type="button" onClick={() => applyPreset(item.id)} aria-pressed={preset === item.id} disabled={busy} className={`min-h-9 rounded-full border px-3 text-[11px] font-medium tabular-nums transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${preset === item.id ? "border-accent-cyan/60 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground hover:border-accent-cyan/40 hover:text-accent-ivory"}`}>{item.label}</button>
                  ))}
                </div>
                {SIZE_PRESETS.find((item) => item.id === preset)?.note ? <p className="mt-1.5 rounded-lg border border-border bg-charcoal-800/50 px-2.5 py-2 text-[11px] leading-4 text-muted-foreground">{SIZE_PRESETS.find((item) => item.id === preset)!.note}</p> : null}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-medium text-muted-foreground">Resize by
                  <select value={resize.mode} disabled={busy} onChange={(event) => { editSize(); setResize((current) => ({ ...current, mode: event.target.value as ResizeSettings["mode"] })); }} className="mt-1.5 h-11 w-full rounded-lg border border-border bg-charcoal-800 px-3 text-sm text-accent-ivory"><option value="dimensions">Dimensions</option><option value="percent">Percentage</option></select>
                </label>
                {resize.mode === "percent" ? <label className="text-xs font-medium text-muted-foreground">Scale (%)
                  <input type="number" min="1" max="500" value={resize.percent} disabled={busy} onChange={(event) => { editSize(); setResize((current) => ({ ...current, percent: Math.max(1, Math.min(500, Number(event.target.value) || 1)) })); }} className="mt-1.5 h-11 w-full rounded-lg border border-border bg-charcoal-800 px-3 text-sm text-accent-ivory" />
                </label> : <fieldset className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-1"><legend className="sr-only">Resize dimensions</legend>
                  <label className="text-xs font-medium text-muted-foreground">{resize.maintainAspectRatio ? resize.fit === "cover" || resize.fit === "pad" ? "Frame width" : resize.widthOnly ? "Target width" : "Max width" : "Output width"}<input type="number" min="1" max="4096" value={resize.width} disabled={busy} onChange={(event) => { editSize(); setResize((current) => ({ ...current, width: Math.max(1, Math.min(4096, Number(event.target.value) || 1)) })); }} className="mt-1.5 h-11 w-full rounded-lg border border-border bg-charcoal-800 px-3 text-sm text-accent-ivory" /></label>
                  {!resize.widthOnly && <label className="text-xs font-medium text-muted-foreground">{resize.maintainAspectRatio ? resize.fit === "cover" || resize.fit === "pad" ? "Frame height" : "Max height" : "Output height"}<input type="number" min="1" max="4096" value={resize.height} disabled={busy} onChange={(event) => { editSize(); setResize((current) => ({ ...current, height: Math.max(1, Math.min(4096, Number(event.target.value) || 1)) })); }} className="mt-1.5 h-11 w-full rounded-lg border border-border bg-charcoal-800 px-3 text-sm text-accent-ivory" /></label>}
                </fieldset>}
              </div>
              {resize.mode === "dimensions" && <div className="space-y-2">
                <label className="flex items-start gap-2 text-xs leading-5 text-muted-foreground"><input type="checkbox" checked={resize.maintainAspectRatio} disabled={busy} onChange={(event) => { clearResults(); setResize((current) => ({ ...current, maintainAspectRatio: event.target.checked, widthOnly: event.target.checked ? current.widthOnly : false })); }} className="mt-0.5 h-4 w-4 accent-accent-cyan"/><span>Lock aspect ratio and fit within the bounds. Smaller images won’t be enlarged.</span></label>
                {resize.maintainAspectRatio && <div>
                  <span className="block text-xs font-medium text-muted-foreground">Fit within the frame</span>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    <button type="button" onClick={() => { clearResults(); setResize((current) => ({ ...current, fit: "contain", widthOnly: current.widthOnly })); }} aria-pressed={(resize.fit ?? "contain") === "contain"} disabled={busy} className={`min-h-10 rounded-lg border px-3 text-xs font-medium transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${(resize.fit ?? "contain") === "contain" ? "border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory" : "border-white/10 bg-charcoal-900 text-muted-foreground hover:border-white/25 hover:text-accent-ivory"}`}>Fit inside</button>
                    <button type="button" onClick={() => { clearResults(); setResize((current) => ({ ...current, fit: "pad", widthOnly: false })); }} aria-pressed={resize.fit === "pad"} disabled={busy} className={`min-h-10 rounded-lg border px-3 text-xs font-medium transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${resize.fit === "pad" ? "border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory" : "border-white/10 bg-charcoal-900 text-muted-foreground hover:border-white/25 hover:text-accent-ivory"}`}>Fit + white padding</button>
                    <button type="button" onClick={() => { clearResults(); setResize((current) => ({ ...current, fit: "cover", widthOnly: false })); }} aria-pressed={resize.fit === "cover"} disabled={busy} className={`min-h-10 rounded-lg border px-3 text-xs font-medium transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${resize.fit === "cover" ? "border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory" : "border-white/10 bg-charcoal-900 text-muted-foreground hover:border-white/25 hover:text-accent-ivory"}`}>Fill and crop</button>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{(resize.fit ?? "contain") === "contain" ? "The whole image is kept and fits inside the bounds — nothing is cropped, and the output keeps its own proportions." : resize.fit === "pad" ? "The whole image is kept and padded to the exact size on white — the output matches the width and height exactly." : "The image fills the bounds completely; edges that don’t fit are cropped away."}</p>
                </div>}
                {resize.maintainAspectRatio && (resize.fit ?? "contain") === "contain" && <label className="ml-6 flex items-start gap-2 text-xs leading-5 text-muted-foreground"><input type="checkbox" checked={Boolean(resize.widthOnly)} disabled={busy} onChange={(event) => { clearResults(); setResize((current) => ({ ...current, widthOnly: event.target.checked })); }} className="mt-0.5 h-4 w-4 accent-accent-cyan"/><span>Auto-calculate height from width <span className="block text-[11px]">Each image keeps its proportions; height is calculated separately per image.</span></span></label>}
                {!resize.maintainAspectRatio && <p className="text-[11px] leading-4 text-muted-foreground">Exact width and height will be used; proportions may change.</p>}
              </div>}
              {estimate && format ? <div className="rounded-xl border border-accent-cyan/25 bg-accent-cyan/5 p-3">
                <p className="text-xs font-semibold text-accent-ivory">Live estimate</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground tabular-nums">{estimate.name}: → {estimate.width} × {estimate.height} px · {outputLabel(format)} · ~{formatBytes(estimate.bytes)}{estimate.met === true ? <span className="text-accent-emerald"> · within your limit</span> : estimate.met === false ? <span className="text-accent-orange"> · over your limit</span> : null}</p>
                <p className="mt-1 text-[11px] leading-4 text-muted-foreground">Measured from the first image; each file is resized on its own.</p>
              </div> : null}
              <div>
                <label htmlFor="resizer-format" className="text-sm font-semibold text-accent-ivory">Output format</label>
                <select id="resizer-format" value={format ?? ""} disabled={!formats.length || busy} onChange={(event) => { clearResults(); setFormat(event.target.value as OutputMime); }} className="mt-1.5 h-11 w-full rounded-lg border border-border bg-charcoal-800 px-3 text-sm text-accent-ivory"><option value="">Checking browser support…</option>{formats.map((mime) => <option key={mime} value={mime}>{outputLabel(mime)}{mime === "image/png" ? " · keeps transparency" : mime === "image/jpeg" ? " · widely compatible" : mime === "image/bmp" ? " · lossless, no alpha" : mime === "image/gif" ? " · still image, palette based" : " · transparent where supported"}</option>)}</select>
                {format === "image/jpeg" ? <p className="mt-2 rounded-lg border border-amber-400/20 bg-amber-500/10 px-2.5 py-2 text-[11px] leading-4 text-amber-300/90">Transparency becomes white in JPEG. Output metadata is not retained.</p> : format === "image/png" ? <p className="mt-1 text-[11px] text-muted-foreground">PNG keeps transparent pixels. Metadata is not retained.</p> : format === "image/bmp" ? <p className="mt-1 text-[11px] text-muted-foreground">BMP is lossless but has no alpha channel; transparency becomes white.</p> : format === "image/gif" ? <p className="mt-1 text-[11px] text-muted-foreground">GIF output is a still, palette-based image; transparency becomes white.</p> : <p className="mt-1 text-[11px] text-muted-foreground">Canvas output doesn’t retain embedded EXIF metadata.</p>}
              </div>
              {format !== "image/png" && format !== "image/bmp" && <label className="block text-xs font-medium text-muted-foreground">{format === "image/gif" ? "GIF palette detail" : "Output quality"} <span className="float-right font-semibold text-accent-ivory">{quality}%</span><input type="range" min="30" max="96" value={quality} disabled={busy} onChange={(event) => { clearResults(); setQuality(Number(event.target.value)); }} aria-label="Output quality" className="pf-slider mt-2"/><span className="mt-1 flex justify-between text-[10px]"><span>Smaller file</span><span>More detail</span></span></label>}
              {(format === "image/png" || format === "image/bmp") && <p className="text-[11px] leading-4 text-muted-foreground">{format === "image/png" ? "PNG uses lossless pixel encoding. The resized dimensions change, but the output may not be smaller." : "BMP stores uncompressed, lossless pixels and can produce much larger files."}</p>}
              <div className="rounded-xl border border-border bg-charcoal-800/50 p-3">
                <label htmlFor="resizer-target" className="text-sm font-semibold text-accent-ivory">Max file size <span className="font-normal text-muted-foreground">(optional)</span></label>
                <div className="mt-1.5 grid grid-cols-[minmax(0,1fr)_6rem] gap-2">
                  <input id="resizer-target" type="number" min={targetUnit === "KB" ? 5 : 0.005} max={targetUnit === "KB" ? 20480 : 20} step="any" value={targetSize} disabled={busy} onChange={(event) => { clearResults(); setTargetSize(event.target.value); }} placeholder="e.g. 50" aria-invalid={Boolean(targetError)} className="h-11 min-w-0 rounded-lg border border-border bg-charcoal-900 px-3 text-sm text-accent-ivory" />
                  <select aria-label="Target file size unit" value={targetUnit} disabled={busy} onChange={(event) => { clearResults(); setTargetUnit(event.target.value as "KB" | "MB"); }} className="h-11 rounded-lg border border-border bg-charcoal-900 px-3 text-sm text-accent-ivory"><option>KB</option><option>MB</option></select>
                </div>
                {targetError ? <p role="alert" className="mt-1 text-[11px] text-accent-orange">{targetError}</p> : targetSize.trim() ? <p className="mt-1 text-[11px] leading-4 text-muted-foreground">Dimensions stay fixed while quality is adjusted (minimum 65%). PNG preserves transparency but cannot use lossy quality reduction.</p> : <p className="mt-1 text-[11px] leading-4 text-muted-foreground">A best-effort cap. Dimensions stay fixed.</p>}
              </div>
              <p className="text-center text-[11px] leading-4 text-muted-foreground">Processed in your browser. Original files are never overwritten.</p>
            </div>}
          </div>

          <aside className="min-w-0 border-t border-white/10 bg-charcoal-800/60 p-5 backdrop-blur-md sm:p-8 xl:p-9 lg:border-l lg:border-t-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto pf-thin-scrollbar overscroll-contain">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-xl font-semibold text-accent-ivory">{finished.length > 0 ? "Review resized images" : "Image queue"}</h2><p className="mt-1.5 text-sm text-muted-foreground">{jobs.length ? `${jobs.length} of ${MAX_BATCH_FILES} · ${formatBytes(totalInput)} selected` : "Select images in the upload panel to see previews and results here."}</p></div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {(pendingCount > 0 || busy) && <button type="button" disabled={!format || busy || pendingCount === 0 || Boolean(targetError)} onClick={resizeBatch} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan disabled:cursor-not-allowed disabled:opacity-45">{busy ? <><LoaderCircle size={16} className="animate-spin"/> Resizing…</> : `Resize ${pendingCount} ${pendingCount === 1 ? "image" : "images"}`}</button>}
                {finished.length > 1 && <button type="button" onClick={downloadAll} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"><ArrowDownToLine size={16}/> Download all ({finished.length})</button>}
                {jobs.length > 0 && <button type="button" disabled={busy} onClick={clearQueue} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-muted-foreground transition hover:text-accent-orange disabled:opacity-40"><Trash2 size={14}/> Clear files</button>}
              </div>
            </div>
            {finished.length > 0 && (() => {
              const completedInput = finished.reduce((sum, job) => sum + job.file.size, 0);
              const completedOutput = finished.reduce((sum, job) => sum + (job.outputBytes ?? 0), 0);
              const delta = sizeChange(completedInput, completedOutput);
              return <div className={`mt-4 flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm ${delta.larger ? "border-accent-orange/20 bg-accent-orange/5" : "border-accent-emerald/20 bg-accent-emerald/5"}`}><span className="text-muted-foreground">Completed {formatBytes(completedInput)} → {formatBytes(completedOutput)}</span><strong className={delta.larger ? "text-accent-orange" : "text-accent-emerald"}>{delta.larger ? `${delta.percent}% larger` : `${delta.percent}% smaller`}</strong></div>;
            })()}
            {!jobs.length ? <div className="mt-5 flex min-h-64 flex-col items-center justify-center rounded-2xl border border-border bg-charcoal-800/40 px-5 text-center"><div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><FileImage size={22}/></div><p className="mt-4 text-sm font-medium text-accent-ivory">Add an image to begin</p><p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">The output preview and exact dimensions will show up here.</p></div> : <ul className="mt-4 space-y-3">{jobs.map((job) => <li key={job.id} className="min-w-0 rounded-2xl border border-border bg-charcoal-800 p-3 sm:p-4">
              <div className="flex min-w-0 items-start justify-between gap-2"><div className="min-w-0"><p className="truncate text-sm font-semibold text-accent-ivory" title={job.file.name}>{job.file.name}</p><p className="mt-1 text-[11px] text-muted-foreground">Original · {formatBytes(job.file.size)}{job.originalWidth ? ` · ${job.originalWidth} × ${job.originalHeight}` : ""}</p></div><button type="button" disabled={busy} aria-label={`Remove ${job.file.name}`} onClick={() => remove(job)} className="rounded-md p-1.5 text-muted-foreground hover:bg-charcoal-900 hover:text-accent-ivory disabled:opacity-40"><X size={15}/></button></div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="min-w-0"><p className="mb-1 text-[10px] font-medium text-muted-foreground">Original</p><div className="checkerboard flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg">{job.previewFailed ? <FileImage size={18} className="text-muted-foreground"/> : <img src={job.previewUrl} alt={`Original ${job.file.name}`} onLoad={(event) => { const image = event.currentTarget; setJobs((current) => current.map((item) => item.id === job.id ? { ...item, originalWidth: image.naturalWidth, originalHeight: image.naturalHeight } : item)); }} onError={() => setJobs((current) => current.map((item) => item.id === job.id ? { ...item, previewFailed: true } : item))} className="max-h-full max-w-full object-contain"/>}</div></div>
                <div className="min-w-0"><p className="mb-1 text-[10px] font-medium text-accent-emerald">{job.outputMime ? `${job.originalWidth && job.originalHeight ? `${job.originalWidth} × ${job.originalHeight} → ` : ""}${job.outputWidth} × ${job.outputHeight} px · ${outputLabel(job.outputMime)} · ${formatBytes(job.outputBytes!)}` : job.status === "working" ? "Processing" : job.originalWidth && job.originalHeight ? (() => { const d = resizedDimensions(job.originalWidth, job.originalHeight, resize); return <span className="tabular-nums text-cyan-300/90">→ {d.width} × {d.height} px{resize.mode === "percent" ? ` · ${resize.percent}%` : ""}</span>; })() : "Resized preview"}</p><div className="checkerboard flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg">{job.outputUrl ? <img key={job.outputUrl} src={job.outputUrl} alt={`Resized ${job.file.name}`} className="pf-reveal max-h-full max-w-full object-contain"/> : job.status === "working" ? <LoaderCircle size={17} className="animate-spin text-accent-cyan"/> : job.status === "error" ? <p className="px-2 text-center text-[10px] leading-4 text-accent-orange">Couldn’t create a preview</p> : <p className="px-2 text-center text-[10px] leading-4 text-muted-foreground">Preview after resize</p>}</div></div>
              </div>
              {job.status === "error" && <p role="alert" className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-accent-orange"><AlertCircle size={14} className="mt-0.5 shrink-0"/>{job.error}</p>}
              {job.status === "done" && job.outputUrl && <><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><p className="text-xs"><span className="font-semibold text-accent-emerald">{job.outputWidth} × {job.outputHeight}</span><span className="ml-1 text-muted-foreground">· {formatBytes(job.file.size)} → {formatBytes(job.outputBytes!)}</span></p><a href={job.outputUrl} download={nameFor(job.file.name, job.outputMime!)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-accent-cyan px-3 text-xs font-semibold text-charcoal-900 hover:brightness-110"><ArrowDownToLine size={13}/> Download</a><SaveToTrayButton compact getBlob={async () => (await fetch(job.outputUrl!)).blob()} name={nameFor(job.file.name, job.outputMime!)} source="Image resizer" /></div>{targetSize.trim() && <p className={`mt-2 text-[11px] leading-4 ${job.targetMet ? "text-accent-emerald" : "text-accent-orange"}`}>{job.targetMet ? `Target met: output is within ${targetSize} ${targetUnit}.` : `Could not meet the ${targetSize} ${targetUnit} maximum with this format, quality floor, and minimum dimensions. Try a smaller dimension, JPEG/WebP, or a larger limit.`}</p>}</>}
            </li>)}</ul>}
            {finished.length > 1 && <p className="mt-3 text-[11px] leading-4 text-muted-foreground">Download all saves each file separately; your browser may ask to allow multiple downloads.</p>}
          </aside>
        </div>
      </section>
    </div>
  );
}
