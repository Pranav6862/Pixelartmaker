"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Download, Eraser, FileImage, RotateCcw, Upload } from "lucide-react";

export default function BackgroundRemover({ headingLevel = "h1" }: { headingLevel?: "h1" | "h2" }) {
  const [sourceUrl, setSourceUrl] = useState("");
  const [resultUrl, setResultUrl] = useState("");
  const [fileName, setFileName] = useState("image");
  const [busy, setBusy] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const imageRef = useRef<HTMLImageElement>(null);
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

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024) {
      setError("Choose an image file smaller than 20 MB.");
      return;
    }
    selection.current += 1;
    if (urls.current.source) URL.revokeObjectURL(urls.current.source);
    if (urls.current.result) URL.revokeObjectURL(urls.current.result);
    const url = URL.createObjectURL(file);
    urls.current = { source: url, result: "" };
    setSourceUrl(url);
    setImageReady(false);
    setResultUrl("");
    setFileName(file.name.replace(/\.[^.]+$/, "") || "image");
    setError("");
    setNotice("");
    setBusy(false);
  }

  async function removeBackground() {
    const image = imageRef.current;
    if (!image || !sourceUrl || busy) return;
    const requestId = selection.current;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      // Load the same client-only cutout engine used by the editor beta.
      const { keyOutBackground } = await import("@/lib/background");
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (!mounted.current || requestId !== selection.current || !imageRef.current) return;
      const canvas = keyOutBackground(imageRef.current);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("This browser could not export the transparent PNG.");
      if (!mounted.current || requestId !== selection.current) return;
      if (urls.current.result) URL.revokeObjectURL(urls.current.result);
      const url = URL.createObjectURL(blob);
      urls.current.result = url;
      setResultUrl(url);
      setNotice("Background removal is complete. Inspect the cutout before downloading.");
    } catch (caught) {
      if (mounted.current && requestId === selection.current) {
        setError(caught instanceof Error ? caught.message : "Could not remove the background from this image.");
      }
    } finally {
      if (mounted.current && requestId === selection.current) setBusy(false);
    }
  }

  function reset() {
    selection.current += 1;
    if (urls.current.source) URL.revokeObjectURL(urls.current.source);
    if (urls.current.result) URL.revokeObjectURL(urls.current.result);
    urls.current = { source: "", result: "" };
    setSourceUrl(""); setResultUrl(""); setImageReady(false); setBusy(false); setError(""); setNotice("");
  }

  return <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
    <header className="mx-auto max-w-7xl pt-8 text-left">
      {headingLevel === "h1" ? <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Remove image background</h1> : <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">Remove image background</h2>}
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Create a transparent PNG cutout from an image, right in your browser.</p>
    </header>
    <section aria-label="Background removal tool" className="mt-10 rounded-2xl border border-border bg-charcoal-800">
      <div className="grid grid-cols-1 items-start gap-5 p-5 sm:gap-7 sm:p-8 lg:grid-cols-2 lg:gap-8">
        <div className="space-y-5">
          <div><p className="text-sm font-semibold text-accent-ivory">1. Choose an image</p><p className="mt-1 text-xs text-muted-foreground">Clear, high-contrast subjects against a relatively simple background tend to work best.</p></div>
          <label className="flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-charcoal-900/40 p-5 text-center transition-colors hover:border-accent-cyan/60">
            {sourceUrl ? <img ref={imageRef} src={sourceUrl} onLoad={() => setImageReady(true)} onError={() => setError("This image could not be opened in your browser.")} alt="Original image selected for background removal" className="max-h-64 max-w-full object-contain" /> : <><Upload className="text-accent-cyan"/><span className="mt-2 text-sm font-semibold text-accent-ivory">Choose image</span><span className="mt-1 text-xs text-muted-foreground">JPEG, PNG, WebP, BMP or AVIF · up to 20 MB</span></>}
            <input className="sr-only" type="file" accept="image/*" onChange={choose}/>
          </label>
          {sourceUrl && <div className="flex flex-wrap gap-2">
            <button type="button" onClick={removeBackground} disabled={busy || !imageReady} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 disabled:cursor-wait disabled:opacity-60"><Eraser size={16}/>{busy ? "Removing background…" : "Remove background"}</button>
            <button type="button" onClick={reset} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold text-accent-ivory"><RotateCcw size={15}/>Start over</button>
          </div>}
          <p className="text-[11px] leading-5 text-muted-foreground">This is the same classical, browser-side cutout algorithm available as a beta in the pixel editor—not an AI cloud service. It estimates the subject from image colors and edges, so results can need cleanup and may be imperfect on complex backgrounds or fine details.</p>
        </div>
        <div className="checkerboard flex min-h-64 flex-col items-center justify-center rounded-2xl border border-border p-5 text-center">
          <p className="mb-5 self-start text-sm font-semibold text-accent-ivory">2. Preview and download</p>
          {resultUrl ? <><img src={resultUrl} alt="Transparent background removal result" className="max-h-64 max-w-full object-contain"/><a href={resultUrl} download={`${fileName}-no-background.png`} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-bold text-charcoal-900"><Download size={16}/>Download transparent PNG</a></> : <><FileImage className="text-accent-cyan"/><p className="mt-3 text-sm text-accent-ivory">Your cutout preview appears here</p></>}
          {notice && <p role="status" className="mt-3 text-xs text-green-300">{notice}</p>}
          {error && <p role="alert" className="mt-3 text-xs text-red-400">{error}</p>}
        </div>
      </div>
      <p className="px-5 pb-5 text-center text-[11px] text-muted-foreground sm:px-8 sm:pb-8">Image processing happens locally in your browser. The selected image is not uploaded to our server.</p>
    </section>
  </div>;
}
