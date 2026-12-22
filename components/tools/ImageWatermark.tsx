"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Download, Stamp, Upload, X } from "lucide-react";
import { countUsage } from "@/lib/usage-counter";

type Anchor = { row: "t" | "m" | "b"; col: "l" | "c" | "r" };

const ANCHORS: { anchor: Anchor; label: string }[] = [
  { anchor: { row: "t", col: "l" }, label: "Top left" },
  { anchor: { row: "t", col: "c" }, label: "Top center" },
  { anchor: { row: "t", col: "r" }, label: "Top right" },
  { anchor: { row: "m", col: "l" }, label: "Middle left" },
  { anchor: { row: "m", col: "c" }, label: "Center" },
  { anchor: { row: "m", col: "r" }, label: "Middle right" },
  { anchor: { row: "b", col: "l" }, label: "Bottom left" },
  { anchor: { row: "b", col: "c" }, label: "Bottom center" },
  { anchor: { row: "b", col: "r" }, label: "Bottom right" },
];

const SWATCHES = ["#ffffff", "#000000", "#22d3ee", "#34d399", "#f472b6", "#f59e0b"];

export default function ImageWatermark({ headingLevel = "h1" }: { headingLevel?: "h1" | "h2" } = {}) {
  const Heading = headingLevel;
  const fileRef = useRef<HTMLInputElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewUrlsRef = useRef<string[]>([]);

  const [image, setImage] = useState<{ name: string; width: number; height: number } | null>(null);
  const [notice, setNotice] = useState("");
  const [text, setText] = useState("© Your Name");
  const [anchor, setAnchor] = useState<Anchor>({ row: "b", col: "r" });
  const [sizePct, setSizePct] = useState(8);
  const [opacity, setOpacity] = useState(75);
  const [rotation, setRotation] = useState(0);
  const [color, setColor] = useState("#ffffff");
  const [outputMime, setOutputMime] = useState<"image/png" | "image/jpeg">("image/png");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      for (const url of previewUrlsRef.current) URL.revokeObjectURL(url);
      previewUrlsRef.current = [];
    };
  }, []);

  const draw = () => {
    const source = imageRef.current;
    const canvas = canvasRef.current;
    if (!source || !canvas) return;
    canvas.width = source.naturalWidth;
    canvas.height = source.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (outputMime === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(source, 0, 0);
    const label = text.trim();
    if (!label) return;
    ctx.save();
    ctx.globalAlpha = Math.min(Math.max(opacity, 0), 100) / 100;
    ctx.fillStyle = color;
    const fontSize = Math.max((sizePct / 100) * canvas.width, 8);
    ctx.font = `600 ${fontSize}px "Inter Variable", Inter, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const pad = canvas.width * 0.04;
    const half = ctx.measureText(label).width / 2;
    const x = anchor.col === "l" ? half + pad : anchor.col === "r" ? canvas.width - half - pad : canvas.width / 2;
    const y = anchor.row === "t" ? fontSize / 2 + pad : anchor.row === "b" ? canvas.height - fontSize / 2 - pad : canvas.height / 2;
    ctx.translate(x, y);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.fillText(label, 0, 0);
    ctx.restore();
  };

  useEffect(() => {
    draw();
    // Redraw whenever a control changes; `image` tracks readiness via ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image, text, anchor, sizePct, opacity, rotation, color, outputMime]);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setNotice("Choose a PNG, JPEG or WebP image.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setNotice("That file is over 20 MB. Choose a smaller image.");
      return;
    }
    const url = URL.createObjectURL(file);
    previewUrlsRef.current.push(url);
    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      setImage({ name: file.name, width: img.naturalWidth, height: img.naturalHeight });
      setNotice("");
    };
    img.onerror = () => setNotice("That image could not be opened. Try re-saving it as a PNG or JPEG.");
    img.src = url;
  };

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    setBusy(true);
    canvas.toBlob((blob) => {
      setBusy(false);
      if (!blob) {
        setNotice("The export could not be created. Try again.");
        return;
      }
      countUsage("image_watermark");
      const url = URL.createObjectURL(blob);
      previewUrlsRef.current.push(url);
      const anchorEl = document.createElement("a");
      const base = image.name.replace(/\.[^.]+$/, "");
      anchorEl.href = url;
      anchorEl.download = outputMime === "image/jpeg" ? `watermarked-${base}.jpg` : `watermarked-${base}.png`;
      anchorEl.click();
    }, outputMime, 0.92);
  };

  const clearImage = () => {
    imageRef.current = null;
    setImage(null);
    setNotice("");
    if (fileRef.current) fileRef.current.value = "";
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  };

  return (
    <section id="image-watermark-tool" aria-label="Image watermark" className="mt-6">
      <p className="sr-only">Add a text watermark to an image.</p>
      <div className="mb-4 grid gap-2">
        <Heading id="image-watermark-heading" className="text-3xl font-semibold tracking-tight text-accent-ivory">Watermark an image</Heading>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">Stamp text over a photo and download the result. Everything happens in your browser — the image is never uploaded.</p>
      </div>

      {notice ? (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-300/40 bg-red-950/30 px-3.5 py-2.5 text-sm text-red-100" role="alert">
          <span className="leading-6">{notice}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="glass-surface flex flex-col gap-7 rounded-2xl p-6">
          <div>
            <h2 className="text-sm font-semibold text-accent-ivory">1. Add an image</h2>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl bg-accent-cyan px-4 py-2 text-sm font-semibold text-ink transition hover:bg-accent-cyan/85">
                <Upload size={16} aria-hidden="true" /> Choose image
              </button>
              {image ? (
                <span className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-charcoal-800/70 px-3 py-2 text-xs font-medium text-muted-foreground">
                  {image.name} · {image.width} × {image.height}
                  <button type="button" onClick={clearImage} aria-label="Remove image" className="rounded-full p-0.5 transition hover:bg-white/10 hover:text-accent-ivory"><X size={13} aria-hidden="true" /></button>
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">PNG, JPEG or WebP · up to 20 MB</span>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => handleFile(event.target.files?.[0])} />
          </div>

          <div>
            <label htmlFor="watermark-text" className="text-sm font-semibold text-accent-ivory">2. Style the watermark</label>
            <div className="mt-3 space-y-5">
              <div>
                <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Watermark text</span>
                <input id="watermark-text" type="text" value={text} onChange={(event) => setText(event.target.value)} placeholder="© Your Name" className="mt-1 w-full rounded-xl border border-white/10 bg-charcoal-800/60 px-3 py-2 text-sm text-accent-ivory placeholder:text-muted-foreground/60 focus:border-accent-cyan/60 focus:outline-none" />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Position</span>
                <div className="grid w-fit grid-cols-3 gap-1.5" role="group" aria-label="Watermark position">
                  {ANCHORS.map(({ anchor: item, label }) => {
                    const active = item.row === anchor.row && item.col === anchor.col;
                    return (
                      <button key={label} type="button" onClick={() => setAnchor(item)} aria-label={label} aria-pressed={active} title={label}
                        className={`h-8 w-10 rounded-lg border transition ${active ? "border-accent-cyan/60 bg-accent-cyan/15" : "border-white/10 bg-charcoal-800/60 hover:border-white/25"}`}>
                        <span className={`mx-auto block h-1.5 w-1.5 rounded-full ${active ? "bg-accent-cyan" : "bg-white/25"}`} />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground"><label htmlFor="watermark-size">Size</label><span className="tabular-nums">{sizePct}%</span></div>
                  <input id="watermark-size" type="range" min={2} max={40} step={1} value={sizePct} onChange={(event) => setSizePct(Number(event.target.value))} className="pf-slider mt-1.5 w-full" style={{ "--value": `${((sizePct - 2) / 38) * 100}%` } as CSSProperties} />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground"><label htmlFor="watermark-opacity">Opacity</label><span className="tabular-nums">{opacity}%</span></div>
                  <input id="watermark-opacity" type="range" min={5} max={100} step={1} value={opacity} onChange={(event) => setOpacity(Number(event.target.value))} className="pf-slider mt-1.5 w-full" style={{ "--value": `${((opacity - 5) / 95) * 100}%` } as CSSProperties} />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-muted-foreground"><label htmlFor="watermark-rotation">Rotation</label><span className="tabular-nums">{rotation}°</span></div>
                  <input id="watermark-rotation" type="range" min={-45} max={45} step={1} value={rotation} onChange={(event) => setRotation(Number(event.target.value))} className="pf-slider mt-1.5 w-full" style={{ "--value": `${((rotation + 45) / 90) * 100}%` } as CSSProperties} />
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-5">
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Color</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {SWATCHES.map((swatch) => (
                      <button key={swatch} type="button" onClick={() => setColor(swatch)} aria-label={`Watermark color ${swatch}`} aria-pressed={color === swatch}
                        className={`h-7 w-7 rounded-full border transition ${color === swatch ? "border-accent-cyan ring-2 ring-accent-cyan/50" : "border-white/20 hover:border-white/45"}`} style={{ backgroundColor: swatch }} />
                    ))}
                    <label className="ml-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-charcoal-800/70 text-[10px] text-muted-foreground transition hover:border-white/35" title="Custom color">
                      <input type="color" value={color} onChange={(event) => setColor(event.target.value)} className="h-0 w-0 opacity-0" aria-label="Custom watermark color" />
                      +
                    </label>
                  </div>
                </div>
                <div>
                  <label htmlFor="watermark-output" className="mb-1.5 block text-xs font-medium text-muted-foreground">Output format</label>
                  <select id="watermark-output" value={outputMime} onChange={(event) => setOutputMime(event.target.value as "image/png" | "image/jpeg")} className="rounded-xl border border-white/10 bg-charcoal-800/60 px-3 py-2 text-sm text-accent-ivory focus:border-accent-cyan/60 focus:outline-none">
                    <option value="image/png">PNG (keeps transparency)</option>
                    <option value="image/jpeg">JPEG (flattens)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-surface flex flex-col rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-accent-ivory">3. Preview and download</h2>
          <div className="mt-4 flex min-h-64 flex-1 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-charcoal-800/70 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:14px_14px]">
            {image ? (
              <canvas ref={canvasRef} className="max-h-[26rem] w-auto max-w-full object-contain" aria-label="Watermarked preview" />
            ) : (
              <div className="px-6 py-10 text-center">
                <Stamp size={34} className="mx-auto text-muted-foreground/50" aria-hidden="true" />
                <p className="mt-3 text-sm text-muted-foreground">Choose an image to see the watermark preview.</p>
              </div>
            )}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <button type="button" onClick={download} disabled={!image || busy} className="glass-btn inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold">
              <Download size={15} aria-hidden="true" /> {busy ? "Exporting…" : "Download watermarked image"}
            </button>
            <p className="text-xs text-muted-foreground">The preview shows the full image at download quality.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
