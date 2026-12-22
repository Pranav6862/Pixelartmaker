"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, FileImage, RotateCcw, RotateCw, Trash2 } from "lucide-react";
import ImageFilePicker from "@/components/tools/ImageFilePicker";
import { gifFrameCount } from "@/lib/image-size-reducer";
import { countUsage } from "@/lib/usage-counter";

export default function ImageCropper({ headingLevel = "h1" }: { headingLevel?: "h1" | "h2" } = {}) {
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [crop, setCrop] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [cropPreset, setCropPreset] = useState<"original" | "square" | "portrait" | "landscape" | "free">("original");
  const [rotation, setRotation] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const imageRef = useRef<HTMLImageElement>(null);
  const urlsRef = useRef({ sourceUrl: "", result: "" });
  const mountedRef = useRef(false);
  const selectionRef = useRef(0);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; if (urlsRef.current.sourceUrl) URL.revokeObjectURL(urlsRef.current.sourceUrl); if (urlsRef.current.result) URL.revokeObjectURL(urlsRef.current.result); };
  }, []);

  function clearImage() {
    if (urlsRef.current.sourceUrl) URL.revokeObjectURL(urlsRef.current.sourceUrl);
    if (urlsRef.current.result) URL.revokeObjectURL(urlsRef.current.result);
    urlsRef.current = { sourceUrl: "", result: "" };
    setFile(null); setSourceUrl(""); setResult(""); setDimensions({ width: 0, height: 0 }); setCrop({ x: 0, y: 0, width: 0, height: 0 }); setCropPreset("original"); setRotation(0); setFlipX(false); setFlipY(false); setError("");
  }
  async function chooseFile(next: File) {
    const selection = ++selectionRef.current;
    if (!next.type.startsWith("image/") || next.size > 20 * 1024 * 1024) { setError("Choose an image file smaller than 20 MB."); return; }
    if (next.type === "image/gif" || next.name.toLowerCase().endsWith(".gif")) {
      try {
        if (await gifFrameCount(next) > 1) { if (selection === selectionRef.current) setError("Animated GIFs are not supported by the cropper. Use a static image to avoid losing animation."); return; }
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "This GIF could not be checked."); return;
      }
    }
    if (selection !== selectionRef.current) return;
    setError(""); setFile(next); if (urlsRef.current.sourceUrl) URL.revokeObjectURL(urlsRef.current.sourceUrl); if (urlsRef.current.result) URL.revokeObjectURL(urlsRef.current.result); const url = URL.createObjectURL(next); urlsRef.current = { sourceUrl: url, result: "" }; setSourceUrl(url); setResult(""); setRotation(0); setFlipX(false); setFlipY(false);
  }
  function loaded() {
    const image = imageRef.current; if (!image) return;
    const width = image.naturalWidth, height = image.naturalHeight;
    setDimensions({ width, height }); setCrop({ x: 0, y: 0, width, height }); setCropPreset("original");
  }
  function applyAspect(preset: "original" | "square" | "portrait" | "landscape") {
    if (dimensions.width < 1 || dimensions.height < 1) return;
    if (preset === "original") {
      setCrop({ x: 0, y: 0, width: dimensions.width, height: dimensions.height });
      setCropPreset(preset);
      invalidateResult();
      return;
    }
    const ratio = preset === "square" ? 1 : preset === "portrait" ? 4 / 5 : 16 / 9;
    const imageRatio = dimensions.width / dimensions.height;
    const width = imageRatio > ratio ? Math.round(dimensions.height * ratio) : dimensions.width;
    const height = imageRatio > ratio ? dimensions.height : Math.round(dimensions.width / ratio);
    setCrop({ x: Math.floor((dimensions.width - width) / 2), y: Math.floor((dimensions.height - height) / 2), width, height });
    setCropPreset(preset);
    invalidateResult();
  }
  function invalidateResult() {
    if (urlsRef.current.result) URL.revokeObjectURL(urlsRef.current.result);
    urlsRef.current.result = "";
    setResult("");
  }
  function changeRotation(delta: number) {
    setRotation(current => current + delta);
    invalidateResult();
  }
  function toggleFlip(axis: "x" | "y") {
    if (axis === "x") setFlipX(current => !current);
    else setFlipY(current => !current);
    invalidateResult();
  }
  function updateCrop(key: keyof typeof crop, value: number) {
    const max = key === "x" ? dimensions.width - crop.width : key === "y" ? dimensions.height - crop.height : key === "width" ? dimensions.width - crop.x : dimensions.height - crop.y;
    const min = key === "width" || key === "height" ? 1 : 0;
    const next = Math.max(min, Math.min(max, Math.round(value) || min));
    setCrop(current => ({ ...current, [key]: next, ...(key === "x" ? { width: Math.min(current.width, dimensions.width - next) } : {}), ...(key === "y" ? { height: Math.min(current.height, dimensions.height - next) } : {}) })); setCropPreset("free"); invalidateResult();
  }
  function makeCrop() {
    const image = imageRef.current; if (!image || crop.width < 1 || crop.height < 1) return;
    const canvas = document.createElement("canvas"); const swapped = Math.abs(rotation) % 180 === 90;
    canvas.width = swapped ? crop.height : crop.width; canvas.height = swapped ? crop.width : crop.height;
    const ctx = canvas.getContext("2d"); if (!ctx) { setError("This browser could not create the cropped image."); return; }
    ctx.translate(canvas.width / 2, canvas.height / 2); ctx.rotate(rotation * Math.PI / 180); ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, -crop.width / 2, -crop.height / 2, crop.width, crop.height);
    canvas.toBlob(blob => { if (!mountedRef.current) return; if (!blob || blob.size === 0) { setError("Could not export this image."); return; } if (urlsRef.current.result) URL.revokeObjectURL(urlsRef.current.result); const url = URL.createObjectURL(blob); urlsRef.current.result = url; setResult(url); setError(""); countUsage("image_crop"); }, "image/png");
  }
  function download() {
    if (!result) return; const a = document.createElement("a"); a.href = result; a.download = `${file?.name.replace(/\.[^.]+$/, "") || "image"}-cropped.png`; a.click();
  }
  const numberClass = "mt-1 h-10 w-full rounded-lg border border-border bg-charcoal-900 px-3 text-sm text-accent-ivory";
  return <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
    <header className="mx-auto max-w-7xl pt-8 text-left">{headingLevel === "h1" ? <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Crop images online</h1> : <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">Crop images online</h2>}<p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Adjust the crop, check the preview, then download a copy.</p></header>
    <section aria-label="Image crop and rotate" className="glass-surface mt-10 rounded-2xl border border-border">
      <ol aria-label="Progress" className="flex flex-wrap items-center gap-2 border-b border-white/10 px-5 pb-4 pt-5 text-xs font-medium sm:px-8 xl:px-9">
        {[
          { label: "Choose image", state: file ? "done" : "current" },
          { label: "Adjust crop", state: result ? "done" : file ? "current" : "todo" },
          { label: "Download", state: result ? "current" : "todo" },
        ].map((step, index) => (
          <li key={step.label} aria-current={step.state === "current" ? "step" : undefined} className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 ${step.state === "done" ? "border-accent-emerald/40 bg-accent-emerald/10 text-accent-emerald" : step.state === "current" ? "border-accent-cyan/50 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground"}`}>
            {step.state === "done" ? <CheckCircle2 size={13} aria-hidden="true" /> : <span aria-hidden="true" className="tabular-nums">{index + 1}</span>}
            <span>{step.label}</span>
            <span className="sr-only">{step.state === "done" ? "(done)" : step.state === "current" ? "(current step)" : ""}</span>
          </li>
        ))}
      </ol>
    <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-5 p-5 sm:gap-7 sm:p-8 lg:grid-cols-2 lg:gap-8">
      <div className="space-y-5"><div><p className="text-sm font-semibold text-accent-ivory">1. Choose an image</p><p className="mt-1 text-xs text-muted-foreground">Select a photo, illustration or screenshot to crop.</p></div><ImageFilePicker accept="image/*" title={file ? "Choose a different image" : "Choose an image"} description="JPEG, PNG, WebP, GIF, BMP or AVIF · up to 20 MB" onFile={chooseFile} />
        {file && dimensions.width > 0 && <><div><p className="text-sm font-semibold text-accent-ivory">2. Adjust the crop</p><p className="mt-1 text-xs text-muted-foreground">Set the bounds, then rotate or flip if needed.</p></div><div className="flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">Original: {dimensions.width} × {dimensions.height} px</p><button type="button" onClick={clearImage} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border px-2.5 text-[11px] font-medium text-muted-foreground transition hover:text-accent-orange"><Trash2 size={13}/> Clear image</button></div><div><p className="mb-2 text-xs font-medium text-muted-foreground">Aspect ratio</p><div className="grid grid-cols-4 gap-2">{([{ id: "original", label: "Original" }, { id: "square", label: "1:1" }, { id: "portrait", label: "4:5" }, { id: "landscape", label: "16:9" }] as const).map(preset => <button key={preset.id} type="button" aria-pressed={cropPreset === preset.id} onClick={() => applyAspect(preset.id)} className={`min-h-10 rounded-lg border px-2 text-xs font-medium transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${cropPreset === preset.id ? "border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory" : "border-white/10 bg-charcoal-900 text-muted-foreground hover:border-white/25 hover:text-accent-ivory"}`}>{preset.label}</button>)}</div></div><div className="grid grid-cols-2 gap-3">{([ ["x","Left (px)"], ["y","Top (px)"], ["width","Crop width (px)"], ["height","Crop height (px)"] ] as const).map(([key,label])=><label key={key} className="text-xs font-medium text-muted-foreground">{label}<input className={numberClass} type="number" min={key === "x" || key === "y" ? 0 : 1} max={key === "x" ? dimensions.width : key === "y" ? dimensions.height : key === "width" ? dimensions.width - crop.x : dimensions.height - crop.y} value={crop[key]} onChange={e=>updateCrop(key,Number(e.target.value))}/></label>)}</div>
          <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>changeRotation(-90)} className="min-h-10 rounded-lg border border-white/10 bg-charcoal-900 px-3 text-xs text-accent-ivory transition hover:border-white/25 hover:bg-charcoal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"><RotateCcw size={14} className="mr-1 inline"/>Rotate left</button><button type="button" onClick={()=>changeRotation(90)} className="min-h-10 rounded-lg border border-white/10 bg-charcoal-900 px-3 text-xs text-accent-ivory transition hover:border-white/25 hover:bg-charcoal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"><RotateCw size={14} className="mr-1 inline"/>Rotate right</button><button type="button" aria-pressed={flipX} onClick={()=>toggleFlip("x")} className={`min-h-10 rounded-lg border px-3 text-xs transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${flipX ? "border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory" : "border-white/10 bg-charcoal-900 text-accent-ivory hover:border-white/25"}`}>Flip horizontal</button><button type="button" aria-pressed={flipY} onClick={()=>toggleFlip("y")} className={`min-h-10 rounded-lg border px-3 text-xs transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${flipY ? "border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory" : "border-white/10 bg-charcoal-900 text-accent-ivory hover:border-white/25"}`}>Flip vertical</button></div>
          <button type="button" onClick={makeCrop} className="min-h-12 w-full rounded-xl bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan">Apply crop</button></>}
      </div>
      <div className="flex min-h-[18rem] flex-col rounded-2xl border border-border bg-charcoal-900/40 p-5 text-center sm:min-h-[24rem] sm:p-7"><p className="self-start text-sm font-semibold text-accent-ivory">3. Preview and download</p><div className="flex flex-1 flex-col items-center justify-center">{sourceUrl && !result && <><img ref={imageRef} src={sourceUrl} onLoad={loaded} alt="Image selected for cropping" style={{ transform: `rotate(${rotation}deg) scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})` }} className="max-h-40 max-w-full object-contain transition-transform duration-200 motion-reduce:transition-none sm:max-h-64"/><p className="mt-3 text-xs text-muted-foreground">Crop coordinates are measured from the top-left corner.</p></>}{result && <><img key={result} src={result} alt="Cropped image preview" className="pf-reveal max-h-40 max-w-full object-contain sm:max-h-64"/><button type="button" onClick={download} className="mt-4 inline-flex min-h-11 w-full max-w-xs items-center justify-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"><Download size={16} aria-hidden="true"/>Download cropped PNG</button><p className="mt-2 text-[11px] text-muted-foreground">Saved as {(file?.name.replace(/\.[^.]+$/, "") || "image")}-cropped.png</p></>}{!sourceUrl && <><FileImage className="text-accent-cyan"/><p className="mt-3 text-sm text-accent-ivory">Preview appears here</p></>}{error && <p role="alert" className="mt-3 text-xs text-red-400">{error}</p>}</div></div>
    </div><p className="px-5 pb-5 text-center text-[11px] text-muted-foreground sm:px-8 sm:pb-8">Images are processed locally in your browser. No upload; original files are never overwritten.</p>
    </section>
  </div>;
}
