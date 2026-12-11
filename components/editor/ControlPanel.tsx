"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Settings2, SlidersHorizontal, Sparkles } from "lucide-react";
import { DEFAULT_SETTINGS, PALETTE_NAMES, type DitherMode, type PaletteName, type PixelSettings } from "@/lib/pixel-art";

interface ControlPanelProps {
  settings: PixelSettings;
  onChange: (settings: PixelSettings) => void;
  imageLongSide?: number;
}

const swatches: Record<string, string[]> = {
  Original: ["#f1d1a4", "#57a99b", "#314650", "#c06f56"],
  "Game Boy": ["#0f380f", "#245022", "#306230", "#62902c", "#8bac0f", "#9bbc0f"],
  "SNES-inspired": ["#202b38", "#6397a8", "#e7b46a", "#ce755d"],
  Cyberpunk: ["#10191d", "#08aab5", "#f2a15f", "#d75d55"],
  Warm: ["#2c2522", "#96604a", "#e5aa71", "#f1d5a9"],
  Pastel: ["#53777a", "#84a99a", "#f0d2a2", "#e8a88c"],
  "Neon Sunset": ["#2c1a54", "#a32c86", "#e8447e", "#ffa04f", "#43c6d8"],
};

// Goal-based starting points. Each one configures the four existing controls
// together (pixel size is derived from the image's long edge), then leaves
// every control editable. Values follow the settings table in the guides.
const GOAL_PRESETS: Array<{
  id: string;
  label: string;
  hint: string;
  gridTarget: number;
  colorCount: number;
  palette: PaletteName;
  dithering: DitherMode;
}> = [
  { id: "photo", label: "Photo", hint: "Fine detail · natural tones", gridTarget: 120, colorCount: 32, palette: "Original", dithering: "floyd-steinberg" },
  { id: "avatar", label: "Avatar", hint: "Bold shapes · reads small", gridTarget: 48, colorCount: 16, palette: "Original", dithering: "off" },
  { id: "sprite", label: "Game sprite", hint: "Flat colors · crisp edges", gridTarget: 40, colorCount: 12, palette: "Original", dithering: "off" },
  { id: "gameboy", label: "Handheld green", hint: "Four-tone Game Boy palette", gridTarget: 64, colorCount: 4, palette: "Game Boy", dithering: "off" },
  { id: "snes", label: "16-bit scene", hint: "SNES-inspired · 16 colors", gridTarget: 80, colorCount: 16, palette: "SNES-inspired", dithering: "off" },
];

export default function ControlPanel({ settings, onChange, imageLongSide = 0 }: ControlPanelProps) {
  const [localSettings, setLocalSettings] = useState<PixelSettings>(settings);
  const [activeGoal, setActiveGoal] = useState<string | null>(null);
  // Offer only usable pixel sizes for the loaded image: the fine end stops
  // where blocks get too small to read as pixels (and grids get too dense to
  // stay quick), the chunky end stops where the image dissolves into slabs.
  const pixelMin = imageLongSide > 0 ? Math.max(2, Math.ceil(imageLongSide / 480)) : 2;
  const pixelMax = imageLongSide > 0 ? Math.min(48, Math.max(pixelMin, Math.ceil(imageLongSide / 16))) : 48;
  useEffect(() => {
    const clamped = Math.min(pixelMax, Math.max(pixelMin, settings.pixelSize));
    if (clamped !== settings.pixelSize) onChange({ ...settings, pixelSize: clamped });
  }, [settings, onChange, pixelMin, pixelMax]);
  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleLocalChange = <K extends keyof PixelSettings>(key: K, value: PixelSettings[K]) => {
    setActiveGoal(null);
    setLocalSettings((prev: PixelSettings) => ({ ...prev, [key]: value }));
    onChange({ ...localSettings, [key]: value });
  };

  const applyGoal = (preset: (typeof GOAL_PRESETS)[number]) => {
    const target = imageLongSide > 0 ? Math.round(imageLongSide / preset.gridTarget) : DEFAULT_SETTINGS.pixelSize;
    const next: PixelSettings = {
      pixelSize: Math.min(pixelMax, Math.max(pixelMin, target)),
      colorCount: preset.colorCount,
      palette: preset.palette,
      dithering: preset.dithering,
    };
    setActiveGoal(preset.id);
    setLocalSettings(next);
    onChange(next);
  };

  return (
    <section className="flex h-full flex-col rounded-2xl border border-white/10 bg-charcoal-800 shadow-soft">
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
              const reset = {
                ...DEFAULT_SETTINGS,
                pixelSize: Math.min(pixelMax, Math.max(pixelMin, DEFAULT_SETTINGS.pixelSize)),
              };
              setActiveGoal(null);
              setLocalSettings(reset);
              onChange(reset);
            }}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition hover:bg-charcoal-700 hover:text-accent-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"
            title="Reset all settings"
          >
            <RotateCcw size={13} /> Reset
          </button>
        </div>
      </div>

      <div className="space-y-7 p-5">
        <div className="space-y-2.5">
          <div>
            <p className="text-sm font-medium text-accent-ivory">Quick starts</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">Choose a look; these are starting settings, not locked styles.</p>
          </div>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Starting looks">
            {GOAL_PRESETS.map((preset) => {
              const selected = activeGoal === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => applyGoal(preset)}
                  title={`${preset.label}: applies a starting pixel size, color limit, palette and dithering mode`}
                  className={`min-h-[64px] rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${selected ? "border-accent-cyan/70 bg-accent-cyan/10" : "border-white/10 bg-charcoal-900 hover:border-white/25"}`}
                >
                  <span className="block text-xs font-semibold leading-tight text-accent-ivory">{preset.label}</span>
                  <span className="mt-1 block text-[10px] leading-snug text-muted-foreground">{preset.hint}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Pixel size scales to your image. Fine-tune the sliders and palette below; choose another look anytime to start over.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-end justify-between gap-2">
            <label htmlFor="pixel-size" className="text-sm font-medium text-accent-ivory">Pixel size</label>
            <span className="rounded-md bg-charcoal-900 px-2 py-1 font-mono text-xs text-accent-cyan">{localSettings.pixelSize} px</span>
          </div>
          <input
            id="pixel-size"
            type="range"
            min={pixelMin}
            max={pixelMax}
            step={1}
            value={Math.min(pixelMax, Math.max(pixelMin, localSettings.pixelSize))}
            onChange={(event) => handleLocalChange("pixelSize", Number(event.target.value))}
            className="w-full cursor-pointer accent-accent-cyan"
          />
          <div className="flex justify-between text-[11px] text-muted-foreground"><span>Fine</span><span>Chunky</span></div>
        </div>

        <fieldset className="rounded-xl border border-white/5 bg-charcoal-900 p-4">
          <legend className="flex items-center gap-2 text-sm font-medium text-accent-ivory">
            <Sparkles size={15} className="text-accent-orange" /> Dithering
          </legend>
          <div className="mt-3 grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Dithering mode">
            {([
              { id: "off", label: "Off", hint: "Flat blocks" },
              { id: "floyd-steinberg", label: "Smooth", hint: "Floyd–Steinberg" },
              { id: "bayer", label: "Pattern", hint: "Classic Bayer" },
            ] as const).map((mode) => {
              const selected = localSettings.dithering === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleLocalChange("dithering", mode.id)}
                  title={mode.hint}
                  className={`min-h-[52px] rounded-lg border px-2 py-2 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${selected ? "border-accent-emerald/70 bg-accent-emerald/10 text-accent-ivory" : "border-white/5 bg-charcoal-800 text-muted-foreground hover:border-white/20 hover:text-accent-ivory"}`}
                >
                  <span className="block text-xs font-semibold">{mode.label}</span>
                  <span className="mt-0.5 block text-[9px] leading-tight text-muted-foreground">{mode.hint}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            {localSettings.dithering === "off" && "Clean flat color blocks — the crispest, most poster-like result."}
            {localSettings.dithering === "floyd-steinberg" && "Smooth error diffusion softens gradients with fine texture."}
            {localSettings.dithering === "bayer" && "A regular 4×4 pattern — the classic retro console look."}
          </p>
        </fieldset>



        <div className="space-y-3">
          <div className="flex items-end justify-between gap-2">
            <label htmlFor="color-count" className="text-sm font-medium text-accent-ivory">Palette limit</label>
            <span className="rounded-md bg-charcoal-900 px-2 py-1 font-mono text-xs text-accent-emerald">{localSettings.colorCount} colors</span>
          </div>
          <input
            id="color-count"
            type="range"
            min={4}
            max={32}
            step={1}
            value={localSettings.colorCount}
            onChange={(event) => handleLocalChange("colorCount", Number(event.target.value))}
            className="w-full cursor-pointer accent-accent-emerald"
          />
          <p className="text-[11px] leading-relaxed text-muted-foreground">Caps how many colors your pixel version uses — Original samples your image, presets use up to their available colors.</p>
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
                  className={`min-h-[58px] rounded-lg border px-2.5 py-2 text-left transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${selected ? "border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory" : "border-white/5 bg-charcoal-900 text-muted-foreground hover:border-white/20 hover:text-accent-ivory"}`}
                >
                  <span
                    className="mb-1.5 block h-2 rounded-xs"
                    aria-hidden="true"
                    style={{ backgroundImage: `linear-gradient(90deg, ${swatches[palette].join(", ")})` }}
                  />
                  <span className="block text-[11px] font-medium leading-tight">{palette}</span>
                </button>
              );
            })}
          </div>
        </fieldset>


        <p className="border-t border-white/5 pt-4 text-[11px] leading-relaxed text-muted-foreground">
          <span className="font-semibold text-accent-emerald">Private by design.</span> Image processing happens locally in this browser; your picture is not uploaded to Pixel Art Maker.
        </p>
      </div>
    </section>
  );
}
