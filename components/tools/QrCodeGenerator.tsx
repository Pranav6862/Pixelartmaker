"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, QrCode } from "lucide-react";
import { countUsage } from "@/lib/usage-counter";

const SWATCHES = ["#000000", "#0f172a", "#22d3ee", "#34d399", "#f472b6", "#f59e0b"];

export default function QrCodeGenerator({ headingLevel = "h1" }: { headingLevel?: "h1" | "h2" } = {}) {
  const Heading = headingLevel;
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
    <section id="qr-code-tool" aria-label="QR code generator" className="mt-6">
      <div className="mb-4 grid gap-2">
        <Heading id="qr-code-heading" className="text-3xl font-semibold tracking-tight text-accent-ivory">Generate a QR code</Heading>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">Paste a link or any text and download a QR code as PNG or SVG. Generated in your browser — no sign-up, no tracking.</p>
      </div>

      {error ? (
        <div className="mb-4 rounded-xl border border-red-300/40 bg-red-950/30 px-3.5 py-2.5 text-sm leading-6 text-red-100" role="alert">{error}</div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="glass-surface flex flex-col gap-7 rounded-2xl p-6">
          <div>
            <label htmlFor="qr-content" className="text-sm font-semibold text-accent-ivory">1. Content</label>
            <textarea id="qr-content" value={text} onChange={(event) => setText(event.target.value)} rows={3} placeholder="https://example.com or any text"
              className="mt-3 w-full resize-y rounded-xl border border-white/10 bg-charcoal-800/60 px-3 py-2 text-sm text-accent-ivory placeholder:text-muted-foreground/60 focus:border-accent-cyan/60 focus:outline-none" />
            <p className="mt-1.5 text-xs text-muted-foreground">URLs, Wi-Fi details, contact cards — anything scannable.</p>
          </div>

          <div>
            <span className="text-sm font-semibold text-accent-ivory">2. Style</span>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="qr-size" className="mb-1.5 block text-xs font-medium text-muted-foreground">Download size</label>
                <select id="qr-size" value={size} onChange={(event) => setSize(Number(event.target.value))} className="w-full rounded-xl border border-white/10 bg-charcoal-800/60 px-3 py-2 text-sm text-accent-ivory focus:border-accent-cyan/60 focus:outline-none">
                  <option value={256}>256 × 256 px</option>
                  <option value={512}>512 × 512 px</option>
                  <option value={1024}>1024 × 1024 px</option>
                </select>
              </div>
              <div>
                <label htmlFor="qr-ec" className="mb-1.5 block text-xs font-medium text-muted-foreground">Error correction</label>
                <select id="qr-ec" value={ec} onChange={(event) => setEc(event.target.value as "L" | "M" | "Q" | "H")} className="w-full rounded-xl border border-white/10 bg-charcoal-800/60 px-3 py-2 text-sm text-accent-ivory focus:border-accent-cyan/60 focus:outline-none">
                  <option value="L">Low (7%)</option>
                  <option value="M">Medium (15%)</option>
                  <option value="Q">Quartile (25%)</option>
                  <option value="H">High (30%)</option>
                </select>
              </div>
              <div>
                <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Code color</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {SWATCHES.map((swatch) => (
                    <button key={swatch} type="button" onClick={() => setFg(swatch)} aria-label={`QR code color ${swatch}`} aria-pressed={fg === swatch}
                      className={`h-7 w-7 rounded-full border transition ${fg === swatch ? "border-accent-cyan ring-2 ring-accent-cyan/50" : "border-white/20 hover:border-white/45"}`} style={{ backgroundColor: swatch }} />
                  ))}
                  <label className="ml-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-charcoal-800/70 text-[10px] text-muted-foreground transition hover:border-white/35" title="Custom color">
                    <input type="color" value={fg} onChange={(event) => setFg(event.target.value)} className="h-0 w-0 opacity-0" aria-label="Custom QR code color" />
                    +
                  </label>
                </div>
              </div>
              <div>
                <span className="mb-1.5 block text-xs font-medium text-muted-foreground">Background</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {["#ffffff", "#f8fafc", "#fef9c3", "#ecfeff"].map((swatch) => (
                    <button key={swatch} type="button" onClick={() => setBg(swatch)} aria-label={`QR background ${swatch}`} aria-pressed={bg === swatch}
                      className={`h-7 w-7 rounded-full border transition ${bg === swatch ? "border-accent-cyan ring-2 ring-accent-cyan/50" : "border-white/20 hover:border-white/45"}`} style={{ backgroundColor: swatch }} />
                  ))}
                  <label className="ml-1 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-charcoal-800/70 text-[10px] text-muted-foreground transition hover:border-white/35" title="Custom background">
                    <input type="color" value={bg} onChange={(event) => setBg(event.target.value)} className="h-0 w-0 opacity-0" aria-label="Custom QR background color" />
                    +
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-surface flex flex-col rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-accent-ivory">3. Preview and download</h2>
          <div className="mt-4 flex min-h-64 flex-1 items-center justify-center rounded-xl border border-white/10 bg-charcoal-800/70 p-5">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Generated QR code preview" className="h-auto max-h-72 w-auto rounded-lg shadow-[0_8px_30px_rgba(0,0,0,0.35)]" />
            ) : (
              <div className="px-6 py-10 text-center">
                <QrCode size={34} className="mx-auto text-muted-foreground/50" aria-hidden="true" />
                <p className="mt-3 text-sm text-muted-foreground">Your QR code appears here as you type.</p>
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a download="qr-code.png" href={preview || undefined} aria-disabled={!preview} onClick={(event) => { if (!preview) event.preventDefault(); }}
              className={`glass-btn inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold ${preview ? "" : "pointer-events-none opacity-40"}`}>
              <Download size={15} aria-hidden="true" /> Download PNG
            </a>
            <button type="button" onClick={downloadSvg} disabled={!preview}
              className={`glass-btn inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold ${preview ? "" : "pointer-events-none opacity-40"}`}>
              <Download size={15} aria-hidden="true" /> Download SVG
            </button>
            <p className="text-xs text-muted-foreground">Scan with your phone to test it before printing.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
