"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, QrCode } from "lucide-react";
import { countUsage } from "@/lib/usage-counter";

const CODE_SWATCHES = ["#000000", "#0f172a", "#22d3ee", "#34d399", "#f472b6", "#f59e0b"];
const BG_SWATCHES = ["#ffffff", "#f8fafc", "#fef9c3", "#ecfeff"];
const swatchClass = (active: boolean) => `h-7 w-7 rounded-full border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${active ? "border-accent-cyan ring-2 ring-accent-cyan/50" : "border-white/20 hover:border-white/45"}`;
const inputClass = "mt-1 h-10 w-full rounded-lg border border-border bg-charcoal-900 px-3 text-sm text-accent-ivory placeholder:text-muted-foreground/60 focus:border-accent-cyan/60 focus:outline-none";

export default function QrCodeGenerator({ headingLevel = "h1" }: { headingLevel?: "h1" | "h2" } = {}) {
  const [text, setText] = useState("https://");
  const [size, setSize] = useState(512);
  const [ec, setEc] = useState<"L" | "M" | "Q" | "H">("M");
  const [fg, setFg] = useState("#000000");
  const [bg, setBg] = useState("#ffffff");
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const value = text.trim();
    if (!value || value === "https://") {
      setPreview("");
      setError("");
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      QRCode.toDataURL(value, { width: size, margin: 2, errorCorrectionLevel: ec, color: { dark: fg, light: bg } })
        .then((url) => {
          if (cancelled) return;
          setPreview(url);
          setError("");
        })
        .catch(() => {
          if (cancelled) return;
          setPreview("");
          setError("That content is too long for a QR code. Shorten the text or lower the error correction level.");
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text, size, ec, fg, bg]);

  const downloadSvg = async () => {
    const value = text.trim();
    if (!value) return;
    try {
      const svg = await QRCode.toString(value, { type: "svg", width: size, margin: 2, errorCorrectionLevel: ec, color: { dark: fg, light: bg } });
      const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      const anchorEl = document.createElement("a");
      anchorEl.href = url;
      anchorEl.download = "qr-code.svg";
      anchorEl.click();
      countUsage("qr_generation");
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      setError("The SVG could not be created. Try shorter text.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <header className="mx-auto max-w-7xl pt-8 text-left">
        {headingLevel === "h1" ? <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Generate QR codes online</h1> : <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">Generate QR codes online</h2>}
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Paste a link or any text, adjust the look, and download a QR code as PNG or SVG. Created in your browser — no sign-up, no tracking.</p>
      </header>

      <section id="qr-code-tool" aria-label="QR code generator" className="glass-surface mt-10 rounded-2xl border border-border">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-5 p-5 sm:gap-7 sm:p-8 lg:grid-cols-2 lg:gap-8">
          <div className="space-y-5">
            <div>
              <p className="text-sm font-semibold text-accent-ivory">1. Content</p>
              <p className="mt-1 text-xs text-muted-foreground">URLs, Wi-Fi details, contact cards — anything scannable.</p>
            </div>
            <div>
              <label htmlFor="qr-content" className="text-xs font-medium text-muted-foreground">Link or text</label>
              <textarea id="qr-content" value={text} onChange={(event) => setText(event.target.value)} rows={3} placeholder="https://example.com or any text"
                className="mt-1 w-full resize-y rounded-lg border border-border bg-charcoal-900 px-3 py-2 text-sm text-accent-ivory placeholder:text-muted-foreground/60 focus:border-accent-cyan/60 focus:outline-none" />
            </div>
            {error ? <p role="alert" className="text-xs text-red-400">{error}</p> : null}

            <div>
              <p className="text-sm font-semibold text-accent-ivory">2. Style</p>
              <p className="mt-1 text-xs text-muted-foreground">Size, error correction and colors — the preview updates as you type.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="qr-size" className="text-xs font-medium text-muted-foreground">Download size</label>
                <select id="qr-size" value={size} onChange={(event) => setSize(Number(event.target.value))} className={inputClass}>
                  <option value={256}>256 × 256 px</option>
                  <option value={512}>512 × 512 px</option>
                  <option value={1024}>1024 × 1024 px</option>
                </select>
              </div>
              <div>
                <label htmlFor="qr-ec" className="text-xs font-medium text-muted-foreground">Error correction</label>
                <select id="qr-ec" value={ec} onChange={(event) => setEc(event.target.value as "L" | "M" | "Q" | "H")} className={inputClass}>
                  <option value="L">Low (7%)</option>
                  <option value="M">Medium (15%)</option>
                  <option value="Q">Quartile (25%)</option>
                  <option value="H">High (30%)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-5">
              <div>
                <span className="block text-xs font-medium text-muted-foreground">Code color</span>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {CODE_SWATCHES.map((swatch) => (
                    <button key={swatch} type="button" onClick={() => setFg(swatch)} aria-label={`QR code color ${swatch}`} aria-pressed={fg === swatch} className={swatchClass(fg === swatch)} style={{ backgroundColor: swatch }} />
                  ))}
                  <label className="ml-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-charcoal-800/70 text-[10px] text-muted-foreground transition hover:border-white/35 focus-within:outline focus-within:outline-2 focus-within:outline-accent-cyan" title="Custom color">
                    <input type="color" value={fg} onChange={(event) => setFg(event.target.value)} className="h-0 w-0 opacity-0" aria-label="Custom QR code color" />
                    +
                  </label>
                </div>
              </div>
              <div>
                <span className="block text-xs font-medium text-muted-foreground">Background</span>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {BG_SWATCHES.map((swatch) => (
                    <button key={swatch} type="button" onClick={() => setBg(swatch)} aria-label={`QR background ${swatch}`} aria-pressed={bg === swatch} className={swatchClass(bg === swatch)} style={{ backgroundColor: swatch }} />
                  ))}
                  <label className="ml-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-charcoal-800/70 text-[10px] text-muted-foreground transition hover:border-white/35 focus-within:outline focus-within:outline-2 focus-within:outline-accent-cyan" title="Custom background">
                    <input type="color" value={bg} onChange={(event) => setBg(event.target.value)} className="h-0 w-0 opacity-0" aria-label="Custom QR background color" />
                    +
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="flex min-h-[18rem] flex-col rounded-2xl border border-border bg-charcoal-900/40 p-5 text-center sm:min-h-[24rem] sm:p-7">
            <p className="self-start text-sm font-semibold text-accent-ivory">3. Preview and download</p>
            <div className="flex flex-1 flex-col items-center justify-center">
              {preview ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="Generated QR code preview" className="h-auto max-h-64 w-auto rounded-lg border border-border bg-white shadow-sm" />
                  <div className="mt-4 flex w-full flex-wrap items-center justify-center gap-3">
                    <a download="qr-code.png" href={preview} className="inline-flex min-h-11 w-full max-w-xs items-center justify-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan">
                      <Download size={16} aria-hidden="true" /> Download PNG
                    </a>
                    <button type="button" onClick={downloadSvg} className="glass-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium text-muted-foreground transition hover:text-accent-ivory">
                      <Download size={15} aria-hidden="true" /> Download SVG
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">Scan with your phone to test it before printing.</p>
                </>
              ) : (
                <>
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><QrCode size={22} aria-hidden="true" /></div>
                  <p className="mt-4 text-sm font-medium text-accent-ivory">Your QR code appears here</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">Type a link or any text on the left to generate it.</p>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
