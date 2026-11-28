"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Settings2, SlidersHorizontal, Sparkles } from "lucide-react";
import { DEFAULT_SETTINGS, PALETTE_NAMES, type PixelSettings } from "@/lib/pixel-art";

interface ControlPanelProps {
  settings: PixelSettings;
  onChange: (settings: PixelSettings) => void;
}

const swatches: Record<string, string[]> = {
  Original: ["#f1d1a4", "#57a99b", "#314650", "#c06f56"],
  "Game Boy": ["#0f380f", "#306230", "#8bac0f", "#9bbc0f"],
  "SNES-inspired": ["#202b38", "#6397a8", "#e7b46a", "#ce755d"],
  Cyberpunk: ["#10191d", "#08aab5", "#f2a15f", "#d75d55"],
  Warm: ["#2c2522", "#96604a", "#e5aa71", "#f1d5a9"],
  Pastel: ["#53777a", "#84a99a", "#f0d2a2", "#e8a88c"],
};

export default function ControlPanel({ settings, onChange }: ControlPanelProps) {
  const [localSettings, setLocalSettings] = useState<PixelSettings>(settings);
  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleLocalChange = <K extends keyof PixelSettings>(key: K, value: PixelSettings[K]) => {
    setLocalSettings((prev: PixelSettings) => ({ ...prev, [key]: value }));
    onChange({ ...localSettings, [key]: value });
  };

  return (
    <section className="flex h-full flex-col bg-charcoal-800">
      <div className="border-b border-white/5 p-5">
        <div className="mb-1 flex items-center gap-2 text-accent-cyan">
          <Settings2 size={17} />
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em]">Pixel controls</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-accent-ivory">Shape your image</h2>
          <button
            type="button"
            onClick={() => {
              setLocalSettings(DEFAULT_SETTINGS);
              onChange(DEFAULT_SETTINGS);
            }}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition hover:bg-charcoal-700 hover:text-accent-ivory"
            title="Reset all settings"
          >
            <RotateCcw size={13} /> Reset
          </button>
        </div>
      </div>

      <div className="space-y-7 p-5">
        <div className="space-y-3">
          <div className="flex items-end justify-between gap-2">
            <label htmlFor="pixel-size" className="text-sm font-medium text-accent-ivory">Pixel size</label>
            <span className="rounded-md bg-charcoal-900 px-2 py-1 font-mono text-xs text-accent-cyan">{localSettings.pixelSize} px</span>
          </div>
          <input
            id="pixel-size"
            type="range"
            min={2}
            max={48}
            step={1}
            value={localSettings.pixelSize}
            onChange={(event) => handleLocalChange("pixelSize", Number(event.target.value))}
            className="w-full cursor-pointer accent-accent-cyan"
          />
          <div className="flex justify-between text-[11px] text-muted-foreground"><span>Fine</span><span>Chunky</span></div>
        </div>

        <div className="space-y-3">
          <div className="flex items-end justify-between gap-2">
            <label htmlFor="color-count" className="text-sm font-medium text-accent-ivory">Palette limit</label>
            <span className="rounded-md bg-charcoal-900 px-2 py-1 font-mono text-xs text-accent-emerald">{localSettings.colorCount} colors</span>
          </div>
          <input
            id="color-count"
            type="range"
            min={2}
            max={32}
            step={1}
            value={localSettings.colorCount}
            onChange={(event) => handleLocalChange("colorCount", Number(event.target.value))}
            className="w-full cursor-pointer accent-accent-emerald"
          />
          <p className="text-[11px] leading-relaxed text-muted-foreground">The Original palette is sampled from your image. Presets use up to their available colors.</p>
        </div>

        <fieldset className="space-y-3">
          <legend className="flex items-center gap-2 text-sm font-medium text-accent-ivory">
            <SlidersHorizontal size={15} className="text-accent-orange" /> Palette style
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {PALETTE_NAMES.map((palette) => {
              const selected = localSettings.palette === palette;
              return (
                <button
                  key={palette}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleLocalChange("palette", palette)}
                  className={`min-h-[58px] rounded-lg border px-2.5 py-2 text-left transition ${selected ? "border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory" : "border-white/5 bg-charcoal-900 text-muted-foreground hover:border-white/20 hover:text-accent-ivory"}`}
                >
                  <span className="mb-1.5 flex gap-1" aria-hidden="true">
                    {swatches[palette].map((color) => <span key={color} className="h-2 w-4 rounded-sm" style={{ backgroundColor: color }} />)}
                  </span>
                  <span className="block text-[11px] font-medium leading-tight">{palette}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="rounded-xl border border-white/5 bg-charcoal-900 p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex gap-3">
              <span className="mt-0.5 text-accent-orange"><Sparkles size={17} /></span>
              <div>
                <span className="text-sm font-medium text-accent-ivory">Floyd–Steinberg dithering</span>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">Adds a patterned texture to help gradients read with fewer colors.</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-label="Toggle Floyd–Steinberg dithering"
              aria-checked={localSettings.dithering}
              onClick={() => handleLocalChange("dithering", !localSettings.dithering)}
              className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${localSettings.dithering ? "bg-accent-emerald" : "bg-charcoal-700"}`}
            >
              <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${localSettings.dithering ? "left-6" : "left-1"}`} />
            </button>
          </div>
        </div>

        <p className="border-t border-white/5 pt-4 text-[11px] leading-relaxed text-muted-foreground">
          <span className="font-semibold text-accent-emerald">Private by design.</span> Image processing happens locally in this browser; your picture is not uploaded to PixelForge.
        </p>
      </div>
    </section>
  );
}
