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
      const { naturalWidth, naturalHeight } = imageRef.current;
      if (naturalWidth * naturalHeight > 40_000_000) {
        throw new Error("This image has too many pixels to process safely. Resize it to 40 megapixels or less, then try again.");
      }
      // Keep the hard-masked edge band narrow here so subjects near the frame
      // are less likely to be clipped; editor behavior keeps the existing default.
      const canvas = keyOutBackground(imageRef.current, { borderBandRatio: 0.025 });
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

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <header className="mx-auto max-w-7xl pt-8 text-left">
        {headingLevel === "h1" ? (
          <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Remove image background</h1>
        ) : (
          <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">Remove image background</h2>
        )}
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Make a transparent PNG cutout, privately in your browser.</p>
      </header>

      <section aria-label="Background removal tool" className="mt-7 overflow-hidden rounded-2xl border border-border bg-charcoal-800">
        <div className="grid grid-cols-1 gap-4 p-4 sm:gap-5 sm:p-6 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-charcoal-900/45 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-accent-ivory">1. Source image</h3>
              {sourceUrl && imageReady && <span className="text-xs text-muted-foreground">{imageRef.current?.naturalWidth} × {imageRef.current?.naturalHeight}</span>}
            </div>
            <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm font-medium text-accent-ivory transition hover:border-accent-cyan/60 hover:text-accent-cyan">
              <Upload size={16} className="text-accent-cyan" />
              <span>{sourceUrl ? "Choose a different image" : "Choose an image"}</span>
              <input className="sr-only" type="file" accept="image/*" onChange={choose}/>
            </label>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">PNG, JPEG, WebP, BMP or AVIF · max 20 MB</p>
            {sourceUrl ? (
              <div className="mt-4 flex min-h-52 items-center justify-center rounded-lg border border-border bg-charcoal-900 p-3 sm:min-h-60">
                <img ref={imageRef} src={sourceUrl} onLoad={() => setImageReady(true)} onError={() => setError("This image could not be opened in your browser.")} alt="Original image selected for background removal" className="max-h-56 max-w-full object-contain" />
              </div>
            ) : (
              <div className="mt-4 flex min-h-52 flex-col items-center justify-center rounded-lg border border-border bg-charcoal-900/70 px-4 text-center sm:min-h-60">
                <FileImage size={24} className="text-muted-foreground" />
                <p className="mt-2 text-xs text-muted-foreground">Your selected image will appear here.</p>
              </div>
            )}
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={removeBackground} disabled={busy || !imageReady} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
                <Eraser size={16}/>{busy ? "Removing…" : "Remove background"}
              </button>
              {sourceUrl && <button type="button" onClick={reset} aria-label="Clear selected image" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border px-3 text-muted-foreground transition hover:text-accent-ivory"><RotateCcw size={15}/></button>}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-charcoal-900/45 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-accent-ivory">2. Transparent result</h3>
              {resultUrl && <span className="text-xs text-emerald-300">Ready to download</span>}
            </div>
            <div className="checkerboard flex min-h-[19rem] flex-col items-center justify-center rounded-lg border border-border p-4 text-center sm:min-h-[21rem]">
              {resultUrl ? (
                <>
                  <img src={resultUrl} alt="Background-removed transparent PNG preview" className="max-h-64 max-w-full object-contain" />
                  <a href={resultUrl} download={`${fileName}-no-background.png`} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110"><Download size={16}/>Download PNG</a>
                </>
              ) : (
                <>
                  <FileImage size={24} className="text-muted-foreground" />
                  <p className="mt-2 text-xs text-muted-foreground">Your cutout preview will appear here.</p>
                </>
              )}
              {notice && <p role="status" className="mt-3 text-xs text-emerald-300">{notice}</p>}
              {error && <p role="alert" className="mt-3 text-xs text-red-400">{error}</p>}
            </div>
            <details className="mt-3 rounded-lg border border-border/70 px-3 py-2 text-xs text-muted-foreground">
              <summary className="cursor-pointer font-medium text-accent-ivory">About the result</summary>
              <p className="mt-2 leading-5">This browser-based cutout estimates the subject from image colors and edges; it is not an AI cloud service. Simple, contrasting backgrounds work best. Inspect the edges—complex scenes and fine details may need touch-up in another editor.</p>
            </details>
          </div>
        </div>
        <p className="border-t border-border px-4 py-3 text-center text-[11px] text-muted-foreground sm:px-6">Files stay on your device; processing is done locally in your browser.</p>
      </section>
    </div>
  );
}
