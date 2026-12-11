"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { countUsage } from "@/lib/usage-counter";
import { Download, FileImage, Trash2, Upload } from "lucide-react";
import JSZip from "jszip";
import { buildPngIco } from "@/lib/favicon";

const sizes = [16, 32, 48, 180, 192, 512];
type IconFiles = { zip: string; preview: string };

export default function FaviconMaker() {
  const [source, setSource] = useState("");
  const [files, setFiles] = useState<IconFiles | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const urlsRef = useRef({ source: "", zip: "", preview: "" });
  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; Object.values(urlsRef.current).forEach(url => { if (url) URL.revokeObjectURL(url); }); };
  }, []);
  function clearImage() {
    Object.values(urlsRef.current).forEach(url => { if (url) URL.revokeObjectURL(url); });
    urlsRef.current = { source: "", zip: "", preview: "" };
    setSource(""); setFiles(null); setError("");
  }
  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024) { setError("Choose an image file smaller than 20 MB."); return; }
    Object.values(urlsRef.current).forEach(url => { if (url) URL.revokeObjectURL(url); }); const url = URL.createObjectURL(file); urlsRef.current = { source: url, zip: "", preview: "" }; setSource(url); setFiles(null); setError("");
  }
  async function generate() {
    if (!source) return;
    setBusy(true); setError("");
    try {
      const image = await createImageBitmap(await (await fetch(source)).blob());
      if (!mountedRef.current) { image.close(); return; }
      if (image.width * image.height > 40_000_000) {
        image.close();
        throw new Error("This image has too many pixels to process safely. Please use an image under 40 megapixels.");
      }
      const zip = new JSZip(); const pngs = new Map<number, Uint8Array>();
      for (const size of sizes) {
        const canvas = document.createElement("canvas"); canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Canvas export is unavailable in this browser.");
        ctx.clearRect(0, 0, size, size); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        const scale = Math.min(size / image.width, size / image.height); const w = image.width * scale, h = image.height * scale;
        ctx.drawImage(image, (size - w) / 2, (size - h) / 2, w, h);
        const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Could not export PNG icons.")), "image/png"));
        const bytes = new Uint8Array(await blob.arrayBuffer());
        if (!mountedRef.current) { image.close(); return; }
        pngs.set(size, bytes); zip.file(`favicon-${size}x${size}.png`, bytes);
      }
      image.close();
      // Modern browsers accept PNG-compressed images inside a standard ICO directory.
      zip.file("favicon.ico", buildPngIco([16, 32, 48], pngs)); zip.file("site.webmanifest", JSON.stringify({ name: "My Website", short_name: "My Site", icons: [{ src: "favicon-192x192.png", sizes: "192x192", type: "image/png" }, { src: "favicon-512x512.png", sizes: "512x512", type: "image/png" }], theme_color: "#ffffff", background_color: "#ffffff", display: "standalone" }, null, 2));
      const blob = await zip.generateAsync({ type: "blob" });
      if (!mountedRef.current || blob.size === 0) return;
      const zipUrl = URL.createObjectURL(blob); const previewUrl = URL.createObjectURL(new Blob([pngs.get(48)!.buffer as ArrayBuffer], { type: "image/png" })); urlsRef.current.zip = zipUrl; urlsRef.current.preview = previewUrl; setFiles({ zip: zipUrl, preview: previewUrl }); countUsage("favicon_generation");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not generate icons from this image."); }
    finally { if (mountedRef.current) setBusy(false); }
  }
  function download() { if (!files) return; const a=document.createElement("a"); a.href=files.zip; a.download="website-favicons.zip"; a.click(); }
  return <section aria-label="Favicon and app icon maker" className="mx-auto mt-8 max-w-6xl overflow-hidden rounded-3xl border border-border bg-charcoal-800 p-4 shadow-soft sm:p-7">
    <header className="mx-auto max-w-2xl text-center"><p className="eyebrow">Image tool · processed on your device</p><h1>Make favicon & app icons</h1><p className="lead mx-auto">Upload a square logo or image to create browser and mobile icon sizes. Download the PNGs, favicon.ico and a starter manifest in one ZIP.</p></header>
    <div className="mx-auto mt-6 grid max-w-3xl gap-5 sm:grid-cols-2"><label className="flex min-h-56 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-charcoal-900/40 p-5 text-center hover:border-accent-cyan/60"><Upload className="text-accent-cyan"/><span className="mt-2 text-sm font-semibold text-accent-ivory">{source ? "Choose a different image" : "Choose logo or image"}</span><span className="mt-1 text-xs text-muted-foreground">PNG, JPEG, WebP or SVG · up to 20 MB</span><input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={choose}/></label>{source && <button type="button" onClick={clearImage} className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-muted-foreground hover:text-accent-orange"><Trash2 size={13}/> Clear image and results</button>}
      <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-border bg-charcoal-900/40 p-5 text-center">{source && <img src={source} alt="Selected icon source" className="h-24 w-24 rounded-xl border border-border bg-white object-contain p-2"/>}{files ? <img src={files.preview} alt="Generated favicon preview" className="mt-3 h-12 w-12" style={{ imageRendering: "pixelated" }}/> : !source && <FileImage className="text-accent-cyan"/>}<p className="mt-3 text-sm font-semibold text-accent-ivory">{files ? "Icons are ready" : source ? "Ready to make your icons" : "Your preview appears here"}</p><p className="mt-1 text-xs text-muted-foreground">Transparent padding preserves your image proportions.</p>{source && !files && <button type="button" disabled={busy} onClick={generate} className="mt-4 min-h-11 rounded-lg bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 disabled:opacity-50">{busy ? "Generating icons…" : "Generate icon pack"}</button>}{files && <button type="button" onClick={download} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-bold text-charcoal-900"><Download size={16}/>Download icon ZIP</button>}</div></div>
    <p className="mt-5 text-center text-xs text-muted-foreground">Includes 16, 32, 48, 180, 192 and 512 px PNGs, a multi-size favicon.ico, and site.webmanifest. Square art is recommended; non-square images are fit and padded, not cropped.</p>{error && <p role="alert" className="mt-3 text-center text-xs text-red-400">{error}</p>}<p className="mt-2 text-center text-[11px] text-muted-foreground">Processed locally in your browser. Your image is never uploaded.</p>
  </section>;
}
