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
  sharpenGrid,
  despeckleGrid,
  applyDuskLight,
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

console.log("despeckling");
{
  const speck = new Uint8ClampedArray(3 * 3 * 4);
  for (let y = 0; y < 3; y += 1) for (let x = 0; x < 3; x += 1) speck[(y * 3 + x) * 4 + 3] = x === 1 && y === 1 ? 255 : 0;
  despeckleGrid(speck, 3, 3);
  check("isolated speck is removed", speck[(1 * 3 + 1) * 4 + 3] === 0);
  const solid = new Uint8ClampedArray(3 * 3 * 4);
  for (let y = 0; y < 3; y += 1) for (let x = 0; x < 3; x += 1) solid[(y * 3 + x) * 4 + 3] = 255;
  despeckleGrid(solid, 3, 3);
  check("solid mass is kept", solid[(1 * 3 + 1) * 4 + 3] === 255 && solid[3] === 255);

  const twoMasses = new Uint8ClampedArray(6 * 3 * 4);
  for (let y = 0; y < 3; y += 1) {
    for (let x = 0; x < 6; x += 1) {
      const solidCell = x < 3 && y < 3;
      twoMasses[(y * 6 + x) * 4 + 3] = solidCell ? 255 : 0;
    }
  }
  twoMasses[(0 * 6 + 4) * 4 + 3] = 255;
  twoMasses[(1 * 6 + 3) * 4 + 3] = 255;
  twoMasses[(1 * 6 + 5) * 4 + 3] = 255;
  despeckleGrid(twoMasses, 6, 3);
  check("tiny detached blob is dropped", twoMasses[(0 * 6 + 4) * 4 + 3] === 0 && twoMasses[(1 * 6 + 5) * 4 + 3] === 0);
  check("main mass survives", twoMasses[(0 * 6 + 1) * 4 + 3] === 255);
}

console.log("edge sharpening");
{
  const flat = new Uint8ClampedArray(4 * 4 * 4);
  for (let i = 0; i < flat.length; i += 4) { flat[i] = 100; flat[i + 1] = 100; flat[i + 2] = 100; flat[i + 3] = 255; }
  sharpenGrid(flat, 4, 4);
  check("flat field is unchanged", flat[0] === 100 && flat[60] === 100, String(flat[60]));

  const edge = new Uint8ClampedArray(2 * 1 * 4);
  edge.set([40, 40, 40, 255, 200, 200, 200, 255]);
  sharpenGrid(edge, 2, 1);
  check("edges snap apart", edge[0] < 40 && edge[4] > 200, `${edge[0]}/${edge[4]}`);

  const faint = new Uint8ClampedArray(1 * 1 * 4);
  faint.set([80, 90, 100, 30]);
  sharpenGrid(faint, 1, 1);
  check("faint pixels stay untouched", faint[0] === 80 && faint[1] === 90);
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

console.log("dusk lighting");
{
  // Warm light, cool shadows: dark cells rotate toward violet, light cells toward amber.
  const grid = new Uint8ClampedArray(16);
  grid.set([40, 36, 60, 255, 250, 240, 220, 255, 90, 88, 92, 30, 200, 120, 60, 255], 0);
  const coolBefore = grid[2] - grid[0];
  const warmBefore = grid[4] - grid[6];
  applyDuskLight(grid);
  check("shadow cells rotate toward violet", grid[2] - grid[0] > coolBefore);
  check("highlight cells rotate toward amber", grid[4] - grid[6] > warmBefore);
  check("faint cells are left alone", grid[8] === 90 && grid[9] === 88 && grid[10] === 92);
  check("alpha is preserved", grid[3] === 255 && grid[7] === 255 && grid[11] === 30);
  const lumaBefore = 0.2126 * 200 + 0.7152 * 120 + 0.0722 * 60;
  const lumaAfter = 0.2126 * grid[12] + 0.7152 * grid[13] + 0.0722 * grid[14];
  check("values stay put (grade is a hue shift, not a filter)", Math.abs(lumaAfter - lumaBefore) < 22);
}

if (failures > 0) {
  console.error(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log("\nAll pipeline checks passed.");
