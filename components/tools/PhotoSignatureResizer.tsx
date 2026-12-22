"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, FileImage, X } from "lucide-react";
import { countUsage } from "@/lib/usage-counter";
import ImageFilePicker from "@/components/tools/ImageFilePicker";

type FitMode = "pad" | "crop";
type PresetId = "passport" | "exam-photo" | "exam-signature" | "custom";

const PRESETS: { id: PresetId; label: string; width: number; height: number; fileBase: string; note: string }[] = [
  {
    id: "passport",
    label: "Passport photo — 413 × 531 px (3.5 × 4.5 cm)",
    width: 413,
    height: 531,
    fileBase: "photo",
    note: "Standard Indian passport size at 300 DPI. Use a plain white background, face centred, both ears visible.",
  },
  {
    id: "exam-photo",
    label: "Exam photo — 550 × 550 px",
    width: 550,
    height: 550,
    fileBase: "photo",
    note: "Matches the common exam-form minimum (e.g. UPSC CSE 2026: 550–1000 px, 20–200 KB, face covering ¾ of the frame). Always verify your form's notification.",
  },
  {
    id: "exam-signature",
    label: "Exam signature — 350 × 350 px",
    width: 350,
    height: 350,
    fileBase: "signature",
    note: "Matches the common signature size (e.g. UPSC CSE 2026: 350–500 px per side, 20–100 KB). Sign in black ink on plain white paper.",
  },
  {
    id: "custom",
    label: "Custom exact pixels",
    width: 413,
    height: 531,
    fileBase: "",
    note: "",
  },
];

function encodeCanvas(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality / 100));
}

/** Highest quality whose JPEG fits the target bytes; null when even 35 is too big. */
async function encodeWithTarget(canvas: HTMLCanvasElement, targetBytes: number): Promise<{ blob: Blob; quality: number } | null> {
  let low = 35;
  let high = 96;
  let best: { blob: Blob; quality: number } | null = null;
  while (low <= high) {
    const mid = Math.round((low + high) / 2);
    const blob = await encodeCanvas(canvas, mid);
    if (!blob) return best;
    if (blob.size <= targetBytes) {
      best = { blob, quality: mid };
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return best;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const toggleClass = (active: boolean) => `min-h-10 rounded-lg border px-3 text-xs transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${active ? "border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory" : "border-white/10 bg-charcoal-900 text-accent-ivory hover:border-white/25 hover:bg-charcoal-800"}`;
const inputClass = "mt-1 h-10 w-full rounded-lg border border-border bg-charcoal-900 px-3 text-sm text-accent-ivory focus:border-accent-cyan/60 focus:outline-none";

export default function PhotoSignatureResizer({ headingLevel = "h1" }: { headingLevel?: "h1" | "h2" } = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const [image, setImage] = useState<{ name: string; width: number; height: number } | null>(null);
  const [preset, setPreset] = useState<PresetId>("exam-photo");
  const [width, setWidth] = useState(550);
  const [height, setHeight] = useState(550);
  const [fitMode, setFitMode] = useState<FitMode>("pad");
  const [quality, setQuality] = useState(88);
  const [targetKB, setTargetKB] = useState("");
  const [outputInfo, setOutputInfo] = useState<{ bytes: number; met: boolean | null } | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const activePreset = PRESETS.find((item) => item.id === preset) ?? PRESETS[3];

  useEffect(() => {
    return () => {
      for (const url of objectUrlsRef.current) URL.revokeObjectURL(url);
      objectUrlsRef.current = [];
    };
  }, []);

  // Draw the exact output: white canvas at the target pixels, image fitted.
  useEffect(() => {
    const img = imageRef.current;
    const canvas = canvasRef.current;
    if (!image || !img || !canvas) return;
    const w = Math.max(1, Math.min(4096, width));
    const h = Math.max(1, Math.min(4096, height));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    if (fitMode === "pad") {
      const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    } else {
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const sw = w / scale;
      const sh = h / scale;
      ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
    }
  }, [image, width, height, fitMode]);

  // Debounced output-size readout so the KB figure is always honest.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!image || !canvas || !canvas.width) {
      setOutputInfo(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const target = targetKB.trim() ? Number(targetKB) * 1024 : 0;
      if (target > 0) {
        const result = await encodeWithTarget(canvas, target);
        if (cancelled) return;
        setOutputInfo(result ? { bytes: result.blob.size, met: true } : { bytes: 0, met: false });
      } else {
        const blob = await encodeCanvas(canvas, quality);
        if (cancelled) return;
        setOutputInfo(blob ? { bytes: blob.size, met: null } : null);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [image, width, height, fitMode, quality, targetKB]);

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
    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      setImage({ name: file.name, width: img.naturalWidth, height: img.naturalHeight });
      setNotice("");
    };
    img.onerror = () => setNotice("That image could not be opened. Try re-saving it as a PNG or JPEG.");
    img.src = url;
  };

  const applyPreset = (id: PresetId) => {
    setPreset(id);
    const found = PRESETS.find((item) => item.id === id);
    if (found && id !== "custom") {
      setWidth(found.width);
      setHeight(found.height);
    }
  };

  const clearImage = () => {
    imageRef.current = null;
    setImage(null);
    setNotice("");
    setOutputInfo(null);
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  };

  const download = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    setBusy(true);
    setNotice("");
    try {
      const target = targetKB.trim() ? Number(targetKB) * 1024 : 0;
      let result: { blob: Blob; quality: number } | null = null;
      if (target > 0) {
        result = await encodeWithTarget(canvas, target);
      } else {
        const blob = await encodeCanvas(canvas, quality);
        if (blob) result = { blob, quality };
      }
      if (!result) {
        setNotice(target > 0 ? `Even the smallest quality setting exceeds ${targetKB} KB. Increase the limit or shrink the dimensions.` : "The export could not be created. Try again.");
        return;
      }
      countUsage("image_resize");
      const url = URL.createObjectURL(result.blob);
      objectUrlsRef.current.push(url);
      const anchorEl = document.createElement("a");
      const base = activePreset.fileBase || `${image.name.replace(/\.[^.]+$/, "") || "image"}-resized`;
      anchorEl.href = url;
      anchorEl.download = `${base}.jpg`;
      anchorEl.click();
    } finally {
      setBusy(false);
    }
  };

  const stepState = (index: number): "done" | "current" | "todo" => {
    if (index === 0) return image ? "done" : "current";
    return image ? "current" : "todo";
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <header className="mx-auto max-w-7xl pt-8 text-left">
        {headingLevel === "h1" ? <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Resize photos to exact pixels</h1> : <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">Resize photos to exact pixels</h2>}
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Built for exam and application forms: presets for passport photos, exam photos and signatures — exact dimensions, white padding, and the file name the form expects.</p>
      </header>

      <section id="photo-signature-resizer-tool" aria-label="Photo and signature resizer" className="glass-surface mt-10 rounded-2xl border border-border">
        <ol aria-label="Progress" className="flex flex-wrap items-center gap-2 border-b border-white/10 px-5 pb-4 pt-5 text-xs font-medium sm:px-8 xl:px-9">
          {["Choose photo", "Set exact size", "Download"].map((label, index) => {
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

        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-5 p-5 sm:gap-7 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8">
          <div className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-accent-ivory">1. Add a photo or signature</p>
              <p className="mt-1 text-xs text-muted-foreground">Start from the clearest original. Photos: plain white background, face centred.</p>
            </div>
            <ImageFilePicker accept="image/png,image/jpeg,image/webp" title={image ? "Choose a different image" : "Choose an image"} description="PNG, JPEG or WebP · up to 20 MB" onFile={handleFile} />
            {notice ? <p role="alert" className="text-xs text-red-400">{notice}</p> : null}
            {image ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 truncate text-xs text-muted-foreground">{image.name} · {image.width} × {image.height}</p>
                  <button type="button" onClick={clearImage} className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 text-[11px] font-medium text-muted-foreground transition hover:text-accent-orange"><X size={13} aria-hidden="true" /> Clear image</button>
                </div>

                <div>
                  <p className="text-sm font-semibold text-accent-ivory">2. Set the exact size</p>
                  <p className="mt-1 text-xs text-muted-foreground">Pick the preset your form asks for, or enter custom pixels.</p>
                </div>

                <div>
                  <label htmlFor="psr-preset" className="text-xs font-medium text-muted-foreground">Preset</label>
                  <select id="psr-preset" value={preset} onChange={(event) => applyPreset(event.target.value as PresetId)} className={inputClass}>
                    {PRESETS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                  {activePreset.note ? <p className="mt-1.5 rounded-lg border border-border bg-charcoal-800/50 px-2.5 py-2 text-[11px] leading-4 text-muted-foreground">{activePreset.note}</p> : null}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-medium text-muted-foreground">Width (px)
                    <input type="number" min={1} max={4096} value={width} onChange={(event) => { setPreset("custom"); setWidth(Math.max(1, Math.min(4096, Number(event.target.value) || 1))); }} className={inputClass} />
                  </label>
                  <label className="text-xs font-medium text-muted-foreground">Height (px)
                    <input type="number" min={1} max={4096} value={height} onChange={(event) => { setPreset("custom"); setHeight(Math.max(1, Math.min(4096, Number(event.target.value) || 1))); }} className={inputClass} />
                  </label>
                </div>

                <div>
                  <span className="block text-xs font-medium text-muted-foreground">Fit within the frame</span>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setFitMode("pad")} aria-pressed={fitMode === "pad"} className={`inline-flex items-center gap-2 ${toggleClass(fitMode === "pad")}`}>Fit + white padding</button>
                    <button type="button" onClick={() => setFitMode("crop")} aria-pressed={fitMode === "crop"} className={`inline-flex items-center gap-2 ${toggleClass(fitMode === "crop")}`}>Fill and crop</button>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{fitMode === "pad" ? "The whole photo is kept and padded to the exact size on white — safest for forms." : "The photo fills the frame; edges outside the ratio are cropped away."}</p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-muted-foreground"><label htmlFor="psr-quality">JPEG quality</label><span className="tabular-nums">{quality}%</span></div>
                    <input id="psr-quality" type="range" min={35} max={96} step={1} value={quality} onChange={(event) => setQuality(Number(event.target.value))} className="pf-slider mt-1.5 w-full" />
                  </div>
                  <div>
                    <label htmlFor="psr-target" className="text-xs font-medium text-muted-foreground">Max file size <span className="font-normal text-muted-foreground">(optional)</span></label>
                    <div className="mt-1 flex items-center gap-2">
                      <input id="psr-target" type="number" min={5} max={20480} value={targetKB} onChange={(event) => setTargetKB(event.target.value)} placeholder="e.g. 100" className="h-10 w-full rounded-lg border border-border bg-charcoal-900 px-3 text-sm text-accent-ivory placeholder:text-muted-foreground/60 focus:border-accent-cyan/60 focus:outline-none" />
                      <span className="text-xs text-muted-foreground">KB</span>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] leading-4 text-muted-foreground">With a max size set, quality is tuned automatically to fit while keeping the exact dimensions. Processed in your browser — originals never upload.</p>
              </>
            ) : null}
          </div>

          <div className="flex min-h-[18rem] flex-col rounded-2xl border border-border bg-charcoal-900/40 p-5 text-center sm:min-h-[24rem] sm:p-7">
            <p className="self-start text-sm font-semibold text-accent-ivory">3. Preview and download</p>
            <div className="flex flex-1 flex-col items-center justify-center">
              {image ? (
                <>
                  <canvas ref={canvasRef} className="max-h-[22rem] w-auto max-w-full rounded-lg border border-white/10" aria-label="Exact-size output preview" />
                  <p className="mt-3 text-xs text-muted-foreground">
                    Output {width} × {height} px · JPEG
                    {outputInfo ? <> · {formatBytes(outputInfo.bytes)}</> : " · measuring…"}
                    {outputInfo?.met === true ? <span className="text-accent-emerald"> · within your limit</span> : outputInfo?.met === false ? <span className="text-accent-orange"> · over your limit — lower the quality or size</span> : null}
                  </p>
                  <button type="button" onClick={download} disabled={busy} className="mt-4 inline-flex min-h-11 w-full max-w-xs items-center justify-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan disabled:cursor-wait disabled:opacity-60">
                    {busy ? "Exporting…" : <><Download size={16} aria-hidden="true" /> Download {activePreset.fileBase ? `${activePreset.fileBase}.jpg` : "image"}</>}
                  </button>
                  {activePreset.fileBase ? <p className="mt-2 text-[11px] text-muted-foreground">Saved as <span className="font-medium text-accent-ivory">{activePreset.fileBase}.jpg</span> — forms like UPSC expect exactly this file name.</p> : <p className="mt-2 text-[11px] text-muted-foreground">Saved as a JPEG at {width} × {height} px.</p>}
                </>
              ) : (
                <>
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><FileImage size={22} aria-hidden="true" /></div>
                  <p className="mt-4 text-sm font-medium text-accent-ivory">Add a photo to begin</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">The exact-size preview will show up here — white padding included.</p>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
