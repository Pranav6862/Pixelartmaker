"use client";

import { useEffect, useRef, useState } from "react";
import { countUsage } from "@/lib/usage-counter";
import { CheckCircle2, Download, FileImage, Trash2 } from "lucide-react";
import JSZip from "jszip";
import { buildPngIco } from "@/lib/favicon";
import ImageFilePicker from "@/components/tools/ImageFilePicker";

const sizes = [16, 32, 48, 180, 192, 256, 512];
type IconFiles = { zip: string; previews: { size: number; url: string }[] };

export default function FaviconMaker({ headingLevel = "h1" }: { headingLevel?: "h1" | "h2" } = {}) {
  const [source, setSource] = useState("");
  const [files, setFiles] = useState<IconFiles | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const urlsRef = useRef({ source: "", zip: "", previews: [] as string[] });
  const mountedRef = useRef(false);
  function revokeUrls() {
    if (urlsRef.current.source) URL.revokeObjectURL(urlsRef.current.source);
    if (urlsRef.current.zip) URL.revokeObjectURL(urlsRef.current.zip);
    urlsRef.current.previews.forEach((url) => URL.revokeObjectURL(url));
    urlsRef.current = { source: "", zip: "", previews: [] };
  }
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; revokeUrls(); };
  }, []);
  function clearImage() {
    revokeUrls();
    setSource(""); setFiles(null); setError("");
  }
  function choose(file: File) {
    if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024) { setError("Choose an image file smaller than 20 MB."); return; }
    revokeUrls();
    const url = URL.createObjectURL(file); urlsRef.current.source = url; setSource(url); setFiles(null); setError("");
  }
  async function generate() {
    if (!source) return;
    setBusy(true); setError("");
    const image = new Image();
    try {
      image.decoding = "async";
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("This image could not be loaded. Please choose a valid PNG, JPEG, WebP, or SVG image and try again."));
        image.src = source;
      });
      if (!mountedRef.current) return;
      if (image.naturalWidth * image.naturalHeight > 40_000_000) throw new Error("This image has too many pixels to process safely. Please use an image under 40 megapixels.");
      const zip = new JSZip(); const pngs = new Map<number, Uint8Array>();
      for (const size of sizes) {
        const canvas = document.createElement("canvas"); canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Canvas export is unavailable in this browser.");
        ctx.clearRect(0, 0, size, size); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        const scale = Math.min(size / image.naturalWidth, size / image.naturalHeight); const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
        ctx.drawImage(image, (size - w) / 2, (size - h) / 2, w, h);
        const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Could not export PNG icons.")), "image/png"));
        const bytes = new Uint8Array(await blob.arrayBuffer());
        if (!mountedRef.current) return;
        pngs.set(size, bytes); zip.file(`favicon-${size}x${size}.png`, bytes);
      }
      zip.file("favicon.ico", buildPngIco([16, 32, 48, 256], pngs)); zip.file("site.webmanifest", JSON.stringify({ name: "My Website", short_name: "My Site", icons: [{ src: "favicon-192x192.png", sizes: "192x192", type: "image/png" }, { src: "favicon-512x512.png", sizes: "512x512", type: "image/png" }], theme_color: "#ffffff", background_color: "#ffffff", display: "standalone" }, null, 2));
      const blob = await zip.generateAsync({ type: "blob" });
      if (!mountedRef.current || blob.size === 0) return;
      const zipUrl = URL.createObjectURL(blob);
      const previews = sizes.map((size) => {
        const bytes = pngs.get(size)!;
        const previewBlob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], { type: "image/png" });
        return { size, url: URL.createObjectURL(previewBlob) };
      });
      urlsRef.current.zip = zipUrl;
      urlsRef.current.previews = previews.map(({ url }) => url);
      setFiles({ zip: zipUrl, previews });
      countUsage("favicon_generation");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not generate icons from this image."); }
    finally { if (mountedRef.current) setBusy(false); }
  }
  function download() { if (!files) return; const a=document.createElement("a"); a.href=files.zip; a.download="website-favicons.zip"; a.click(); }
  const panelClass = "flex min-h-[18rem] flex-col rounded-2xl border border-border bg-charcoal-900/35 p-5 sm:min-h-[22rem] sm:p-7";
  return <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
    <header className="mx-auto max-w-7xl pt-8 text-left">{headingLevel === "h1" ? <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Create favicons &amp; app icons</h1> : <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">Create favicons &amp; app icons</h2>}<p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Generate browser and app sizes from one image. Download a ready-to-use icon pack.</p></header>
    <section aria-label="Favicon and app icon maker" className="glass-surface mt-10 rounded-2xl border border-border">
      <ol aria-label="Progress" className="flex flex-wrap items-center gap-2 border-b border-white/10 px-5 pb-4 pt-5 text-xs font-medium sm:px-8 xl:px-9">
        {[
          { label: "Choose image", state: source ? "done" : "current" },
          { label: "Generate icons", state: files ? "done" : source ? "current" : "todo" },
          { label: "Download ZIP", state: files ? "current" : "todo" },
        ].map((step, index) => (
          <li key={step.label} aria-current={step.state === "current" ? "step" : undefined} className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 ${step.state === "done" ? "border-accent-emerald/40 bg-accent-emerald/10 text-accent-emerald" : step.state === "current" ? "border-accent-cyan/50 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground"}`}>
            {step.state === "done" ? <CheckCircle2 size={13} aria-hidden="true" /> : <span aria-hidden="true" className="tabular-nums">{index + 1}</span>}
            <span>{step.label}</span>
            <span className="sr-only">{step.state === "done" ? "(done)" : step.state === "current" ? "(current step)" : ""}</span>
          </li>
        ))}
      </ol>
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 p-5 sm:gap-7 sm:p-8 lg:grid-cols-2 lg:gap-8">
      <div className={panelClass}>
        <p className="mb-4 text-sm font-semibold text-accent-ivory">1. Choose your image</p>
        <ImageFilePicker accept="image/png,image/jpeg,image/webp,image/svg+xml" title={source ? "Choose a different image" : "Choose logo or image"} description="PNG, JPEG, WebP or SVG · up to 20 MB" onFile={choose} />
        {source && <button type="button" onClick={clearImage} className="mt-3 inline-flex min-h-8 self-start items-center gap-1.5 rounded-lg border border-border px-2.5 text-[11px] font-medium text-muted-foreground transition hover:border-accent-orange/50 hover:text-accent-orange"><Trash2 size={14}/> Clear image and results</button>}
      </div>
      <div className={panelClass}>
        <p className="mb-4 text-left text-sm font-semibold text-accent-ivory">2. Preview and generate</p>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
        {source ? <img src={source} alt="Selected icon source" className="h-28 w-28 rounded-2xl border border-border bg-white p-2 object-contain shadow-sm sm:h-32 sm:w-32"/> : <div className="flex h-28 w-28 items-center justify-center rounded-2xl border border-border bg-charcoal-800/60 sm:h-32 sm:w-32"><FileImage size={28} className="text-accent-cyan"/></div>}
        <p className="mt-4 text-sm font-semibold text-accent-ivory">{files ? "Your icon pack is ready" : source ? "Ready to make your icons" : "Your preview appears here"}</p>
        <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">Transparent padding preserves your image proportions.</p>
        {source && !files && <button type="button" disabled={busy} onClick={generate} className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent-cyan px-5 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan disabled:cursor-wait disabled:opacity-60 sm:w-auto">{busy ? "Generating icon pack…" : "Generate icon pack"}</button>}
        {files && <><ul aria-label="Generated icon size previews" className="mt-5 grid w-full grid-cols-4 gap-2 sm:grid-cols-7">{files.previews.map(({ size, url }) => <li key={size} className="flex min-w-0 flex-col items-center gap-1.5 rounded-lg border border-border/70 bg-charcoal-900/45 p-2"><div className="checkerboard flex h-14 w-full items-center justify-center rounded-md"><img src={url} alt="" style={{ width: Math.min(size, 48), height: Math.min(size, 48), imageRendering: "pixelated" }} className="max-w-full object-contain"/></div><span className="text-[10px] font-medium tabular-nums text-muted-foreground">{size}px</span></li>)}</ul><button type="button" onClick={download} className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent-cyan px-5 text-sm font-bold text-charcoal-900 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan sm:w-auto"><Download size={16} aria-hidden="true"/>Download icon ZIP</button><p className="mt-2 text-[11px] text-muted-foreground">Saved as website-favicons.zip</p></>}
        </div>
      </div>
    </div>
    <p className="mx-auto mt-6 max-w-5xl px-5 text-center text-xs leading-5 text-muted-foreground sm:px-8">Includes 16, 32, 48, 180, 192, 256 and 512 px PNGs, a multi-size favicon.ico with a high-resolution 256 px entry, and site.webmanifest. Square art is recommended; non-square images are fit and padded, not cropped.</p>{error && <p role="alert" className="mt-3 text-center text-sm text-red-400">{error}</p>}<p className="px-5 pb-5 pt-3 text-center text-[11px] text-muted-foreground sm:px-8 sm:pb-8">Processed locally in your browser. Your image is never uploaded.</p>
    </section>
  </div>;
}
