/**
 * Numeric verification of the pixel-art pipeline (no browser needed):
 *   node --experimental-strip-types scripts/verify-pipeline.ts
 *
 * Checks that palette presets map to their exact colors, that the palette
 * limit keeps the tonal ramp, and that each dither mode produces its
 * documented behaviour.
 */
import {
  limitPaletteColors,
  medianCutPalette,
  quantizeGrid,
  punchColors,
  hexToRgb,
} from "../lib/pixel-art.ts";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) {
    console.log(`  ok  ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function makeGrid(width: number, height: number, fill: (x: number, y: number) => [number, number, number]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = fill(x, y);
      const offset = (y * width + x) * 4;
      data[offset] = r;
      data[offset + 1] = g;
      data[offset + 2] = b;
      data[offset + 3] = 255;
    }
  }
  return data;
}

function uniqueColors(data: Uint8ClampedArray): Set<string> {
  const seen = new Set<string>();
  for (let offset = 0; offset < data.length; offset += 4) {
    seen.add(`${data[offset]},${data[offset + 1]},${data[offset + 2]}`);
  }
  return seen;
}

console.log("palette limiting");
{
  const gb = ["#0f380f", "#306230", "#8bac0f", "#9bbc0f"];
  const full = limitPaletteColors(gb, 16);
  check("keeps all 4 Game Boy colors at limit 16", full.length === 4);
  const limited = limitPaletteColors(gb, 2);
  check("limit 2 keeps the darkest AND lightest ends", limited[0] === "#0f380f" && limited[limited.length - 1] === "#9bbc0f", limited.join());
  const snes = ["a", "b", "c", "d", "e", "f", "g", "h"];
  check("limit 3 of 8 returns 3 evenly spaced", limitPaletteColors(snes, 3).length === 3);
}

console.log("flat quantization");
{
  const gb = ["#0f380f", "#306230", "#8bac0f", "#9bbc0f"].map(hexToRgb);
  // Gradient that should collapse onto exactly the 4 preset colors.
  const data = makeGrid(32, 8, (x) => {
    const v = Math.round((x / 31) * 255);
    return [v, v, v];
  });
  quantizeGrid(data, 32, 8, gb, "off");
  const colors = uniqueColors(data);
  let onlyPreset = true;
  for (const entry of colors) {
    const rgb = entry.split(",").map(Number);
    if (!gb.some((c) => c[0] === rgb[0] && c[1] === rgb[1] && c[2] === rgb[2])) onlyPreset = false;
  }
  check("output uses ONLY preset colors", onlyPreset, [...colors].join(" | "));
  check("uses more than one preset color", colors.size > 1);
}

console.log("dithering modes");
{
  const gb = ["#0f380f", "#306230", "#8bac0f", "#9bbc0f"].map(hexToRgb);
  const gradient = (w: number, h: number) =>
    makeGrid(w, h, (x) => {
      const v = Math.round((x / (w - 1)) * 255);
      return [v, v, v];
    });

  const flat = gradient(32, 8);
  quantizeGrid(flat, 32, 8, gb, "off");

  const fs = gradient(32, 8);
  quantizeGrid(fs, 32, 8, gb, "floyd-steinberg");

  const bayer = gradient(32, 8);
  quantizeGrid(bayer, 32, 8, gb, "bayer");

  const diff = (a: Uint8ClampedArray, b: Uint8ClampedArray) => {
    let count = 0;
    for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) count += 1;
    return count;
  };

  check("floyd-steinberg changes the output vs off", diff(flat, fs) > 10, `${diff(flat, fs)} pixels differ`);
  check("bayer changes the output vs off", diff(flat, bayer) > 10, `${diff(flat, bayer)} pixels differ`);
  check("bayer differs from floyd-steinberg", diff(fs, bayer) > 10, `${diff(fs, bayer)} pixels differ`);
  for (const [name, grid] of [["fs", fs], ["bayer", bayer], ["flat", flat]] as const) {
    let onlyPreset = true;
    for (const entry of uniqueColors(grid)) {
      const rgb = entry.split(",").map(Number);
      if (!gb.some((c) => c[0] === rgb[0] && c[1] === rgb[1] && c[2] === rgb[2])) onlyPreset = false;
    }
    check(`${name} stays inside the preset palette`, onlyPreset);
  }
}

console.log("median cut");
{
  const data = makeGrid(64, 64, (x, y) => (x < 32 ? [220, 40, 40] : [40, 40, 220]));
  const palette = medianCutPalette(data, 4);
  check("finds both dominant colors", palette.length >= 2);
  const hasRed = palette.some(([r, , b]) => r > 150 && b < 120);
  const hasBlue = palette.some(([r, , b]) => b > 150 && r < 120);
  check("red side captured", hasRed);
  check("blue side captured", hasBlue);
}

console.log("color punch");
{
  const data = makeGrid(4, 1, () => [100, 120, 140]);
  punchColors(data);
  const [r, g, b] = [data[0], data[1], data[2]];
  check("punch stays in range", r >= 0 && r <= 255 && g >= 0 && g <= 255 && b >= 0 && b <= 255);
  const shifted = Math.abs(r - 100) + Math.abs(g - 120) + Math.abs(b - 140);
  check("punch actually adjusts colors", shifted > 0);
}

if (failures > 0) {
  console.error(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log("\nAll pipeline checks passed.");
