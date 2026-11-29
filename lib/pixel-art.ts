export type PaletteName = "Original" | "Game Boy" | "SNES-inspired" | "Cyberpunk" | "Warm" | "Pastel";

export type DitherMode = "off" | "floyd-steinberg" | "bayer";

export interface PixelSettings {
  pixelSize: number;
  colorCount: number;
  palette: PaletteName;
  dithering: DitherMode;
}

export interface PixelRender {
  /** Full-size, nearest-neighbour canvas used for preview and PNG export. */
  preview: HTMLCanvasElement;
  /** The reduced-resolution pixel grid used for compact vector SVG export. */
  pixelGrid: HTMLCanvasElement;
  width: number;
  height: number;
  pixelSize: number;
}

export const DEFAULT_SETTINGS: PixelSettings = {
  pixelSize: 8,
  colorCount: 16,
  palette: "Original",
  dithering: "floyd-steinberg",
};

export const PALETTE_NAMES: PaletteName[] = [
  "Original",
  "Game Boy",
  "SNES-inspired",
  "Cyberpunk",
  "Warm",
  "Pastel",
];

const PRESET_PALETTES: Partial<Record<PaletteName, string[]>> = {
  "Game Boy": ["#0f380f", "#306230", "#8bac0f", "#9bbc0f"],
  "SNES-inspired": [
    "#202b38", "#375c78", "#6397a8", "#b8d3c1", "#f4ead0", "#e7b46a",
    "#ce755d", "#8b4857", "#5e496a", "#86a56f", "#3e765c", "#e8d7a4",
    "#c3a4a1", "#7893ad", "#d7e1dc", "#171c25",
  ],
  Cyberpunk: ["#10191d", "#075b69", "#08aab5", "#8ce3cd", "#f0e8cd", "#f2a15f", "#d75d55"],
  Warm: ["#2c2522", "#62443a", "#96604a", "#c77e56", "#e5aa71", "#f1d5a9", "#9b775e"],
  Pastel: ["#293842", "#53777a", "#84a99a", "#bfd0ad", "#f0d2a2", "#e8a88c", "#c98182", "#f4e8d1"],
};

const MAX_OUTPUT_SIDE = 2048;
const MAX_HISTOGRAM_SAMPLES = 90_000;

/** Classic 4×4 Bayer matrix (values 0–15), the standard ordered-dither pattern. */
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace("#", "");
  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ];
}

/**
 * Take an evenly spaced subset of a palette so a lower limit keeps the full
 * tonal ramp instead of blindly keeping the darkest colors (which made presets
 * look broken at low limits).
 */
export function limitPaletteColors(colors: string[], max: number): string[] {
  if (max >= colors.length) return [...colors];
  if (max <= 1) return [colors[Math.floor(colors.length / 2)]];
  const picked: string[] = [];
  for (let index = 0; index < max; index += 1) {
    const position = Math.round((index * (colors.length - 1)) / (max - 1));
    const color = colors[position];
    if (!picked.includes(color)) picked.push(color);
  }
  return picked;
}

interface HistogramColor {
  r: number;
  g: number;
  b: number;
  count: number;
}

export function medianCutPalette(data: Uint8ClampedArray, requestedColors: number): [number, number, number][] {
  const totalPixels = data.length / 4;
  const stride = Math.max(1, Math.ceil(totalPixels / MAX_HISTOGRAM_SAMPLES));
  const histogram = new Map<number, { r: number; g: number; b: number; count: number }>();

  for (let pixel = 0; pixel < totalPixels; pixel += stride) {
    const offset = pixel * 4;
    if (data[offset + 3] < 12) continue;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const entry = histogram.get(key);
    if (entry) {
      entry.r += r;
      entry.g += g;
      entry.b += b;
      entry.count += 1;
    } else {
      histogram.set(key, { r, g, b, count: 1 });
    }
  }

  const colors: HistogramColor[] = Array.from(histogram.values(), (entry) => ({
    r: entry.r / entry.count,
    g: entry.g / entry.count,
    b: entry.b / entry.count,
    count: entry.count,
  }));
  if (colors.length === 0) return [[0, 0, 0]];

  const boxes: HistogramColor[][] = [colors];
  while (boxes.length < requestedColors) {
    let bestBoxIndex = -1;
    let bestScore = -1;
    let bestChannel: "r" | "g" | "b" = "r";

    boxes.forEach((box, index) => {
      if (box.length < 2) return;
      const ranges = (["r", "g", "b"] as const).map((channel) => {
        const values = box.map((color) => color[channel]);
        return Math.max(...values) - Math.min(...values);
      });
      const channelIndex = ranges.indexOf(Math.max(...ranges));
      const channel = (["r", "g", "b"] as const)[channelIndex];
      const score = ranges[channelIndex] * box.reduce((sum, item) => sum + item.count, 0);
      if (score > bestScore) {
        bestScore = score;
        bestBoxIndex = index;
        bestChannel = channel;
      }
    });

    if (bestBoxIndex < 0) break;
    const box = boxes.splice(bestBoxIndex, 1)[0];
    box.sort((a, b) => a[bestChannel] - b[bestChannel]);
    const halfWeight = box.reduce((sum, color) => sum + color.count, 0) / 2;
    let weight = 0;
    let splitAt = 1;
    for (let index = 0; index < box.length - 1; index += 1) {
      weight += box[index].count;
      if (weight >= halfWeight) {
        splitAt = index + 1;
        break;
      }
    }
    boxes.push(box.slice(0, splitAt), box.slice(splitAt));
  }

  return boxes.map((box) => {
    const weight = box.reduce((sum, color) => sum + color.count, 0);
    const r = box.reduce((sum, color) => sum + color.r * color.count, 0) / weight;
    const g = box.reduce((sum, color) => sum + color.g * color.count, 0) / weight;
    const b = box.reduce((sum, color) => sum + color.b * color.count, 0) / weight;
    return [Math.round(r), Math.round(g), Math.round(b)] as [number, number, number];
  });
}

/**
 * "Redmean" distance: a cheap approximation of perceptual color difference that
 * weighs red and blue errors properly, so greens no longer dominate matches.
 */
export function colorDistance(
  r1: number, g1: number, b1: number,
  r2: number, g2: number, b2: number,
): number {
  const rMean = (r1 + r2) / 2;
  const dR = r1 - r2;
  const dG = g1 - g2;
  const dB = b1 - b2;
  return (2 + rMean / 256) * dR * dR + 4 * dG * dG + (2 + (255 - rMean) / 256) * dB * dB;
}

export function nearestColor(r: number, g: number, b: number, palette: [number, number, number][]): [number, number, number] {
  let closest = palette[0];
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const color of palette) {
    const distance = colorDistance(r, g, b, color[0], color[1], color[2]);
    if (distance < bestDistance) {
      bestDistance = distance;
      closest = color;
    }
  }
  return closest;
}

/**
 * Mild saturation + contrast lift applied before quantization so each block
 * keeps a bold, deliberate color instead of averaging into photo mush.
 */
export function punchColors(data: Uint8ClampedArray): void {
  const saturation = 1.12;
  const contrast = 1.06;
  for (let offset = 0; offset < data.length; offset += 4) {
    if (data[offset + 3] < 12) continue;
    const r = data[offset];
    const g = data[offset + 1];
    const b = data[offset + 2];
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    let nr = luma + (r - luma) * saturation;
    let ng = luma + (g - luma) * saturation;
    let nb = luma + (b - luma) * saturation;
    nr = (nr - 128) * contrast + 128;
    ng = (ng - 128) * contrast + 128;
    nb = (nb - 128) * contrast + 128;
    data[offset] = Math.max(0, Math.min(255, nr));
    data[offset + 1] = Math.max(0, Math.min(255, ng));
    data[offset + 2] = Math.max(0, Math.min(255, nb));
  }
}

/**
 * Quantize a grid in place to `palette`, optionally dithering.
 * `dithering`:
 *  - "off": flat nearest-color mapping (crispest, poster look)
 *  - "floyd-steinberg": error diffusion (organic texture on gradients)
 *  - "bayer": 4×4 ordered pattern (classic console texture)
 */
export function quantizeGrid(
  data: Uint8ClampedArray,
  gridWidth: number,
  gridHeight: number,
  palette: [number, number, number][],
  dithering: DitherMode,
): void {
  if (dithering === "floyd-steinberg") {
    const diffuse = (x: number, y: number, channel: number, error: number, factor: number) => {
      if (x < 0 || x >= gridWidth || y < 0 || y >= gridHeight) return;
      const offset = (y * gridWidth + x) * 4;
      if (data[offset + 3] < 12) return;
      data[offset + channel] = Math.max(0, Math.min(255, data[offset + channel] + error * factor));
    };
    for (let y = 0; y < gridHeight; y += 1) {
      for (let x = 0; x < gridWidth; x += 1) {
        const offset = (y * gridWidth + x) * 4;
        if (data[offset + 3] < 12) continue;
        const oldR = data[offset];
        const oldG = data[offset + 1];
        const oldB = data[offset + 2];
        const chosen = nearestColor(oldR, oldG, oldB, palette);
        const errorR = oldR - chosen[0];
        const errorG = oldG - chosen[1];
        const errorB = oldB - chosen[2];
        data[offset] = chosen[0];
        data[offset + 1] = chosen[1];
        data[offset + 2] = chosen[2];
        for (const [dx, dy, factor] of [[1, 0, 7 / 16], [-1, 1, 3 / 16], [0, 1, 5 / 16], [1, 1, 1 / 16]] as const) {
          diffuse(x + dx, y + dy, 0, errorR, factor);
          diffuse(x + dx, y + dy, 1, errorG, factor);
          diffuse(x + dx, y + dy, 2, errorB, factor);
        }
      }
    }
    return;
  }

  // Ordered dithering offsets each pixel before matching, scaled by the number
  // of colors so the pattern stays visible with small palettes and subtle with
  // large ones.
  const spread = Math.min(56, Math.max(18, 320 / Math.max(2, palette.length)));

  for (let y = 0; y < gridHeight; y += 1) {
    for (let x = 0; x < gridWidth; x += 1) {
      const offset = (y * gridWidth + x) * 4;
      if (data[offset + 3] < 12) continue;
      if (dithering === "bayer") {
        const threshold = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16 - 0.5;
        const push = threshold * spread;
        const chosen = nearestColor(
          Math.max(0, Math.min(255, data[offset] + push)),
          Math.max(0, Math.min(255, data[offset + 1] + push)),
          Math.max(0, Math.min(255, data[offset + 2] + push)),
          palette,
        );
        data[offset] = chosen[0];
        data[offset + 1] = chosen[1];
        data[offset + 2] = chosen[2];
      } else {
        const chosen = nearestColor(data[offset], data[offset + 1], data[offset + 2], palette);
        data[offset] = chosen[0];
        data[offset + 1] = chosen[1];
        data[offset + 2] = chosen[2];
      }
    }
  }
}

/** Convert an already-loaded image to a pixel grid and a nearest-neighbour output canvas. */
/** Anything canvas-drawable with known pixel dimensions. */
export type PixelSource = HTMLImageElement | HTMLCanvasElement;

/**
 * Flood-fill the background out from the four corners with a colour
 * tolerance, leaving the subject on a transparent canvas. Solid or
 * near-solid backgrounds clear cleanly; busy backgrounds keep their pixels.
 */
export function keyOutBackground(image: PixelSource, tolerance = 45): HTMLCanvasElement {
  const sourceWidth = (("naturalWidth" in image && image.naturalWidth) || image.width);
  const sourceHeight = (("naturalHeight" in image && image.naturalHeight) || image.height);
  const canvas = document.createElement("canvas");
  canvas.width = sourceWidth;
  canvas.height = sourceHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Your browser could not create a canvas for this image.");
  context.drawImage(image, 0, 0, sourceWidth, sourceHeight);
  const imageData = context.getImageData(0, 0, sourceWidth, sourceHeight);
  const data = imageData.data;
  const total = sourceWidth * sourceHeight;
  const visited = new Uint8Array(total);
  // Two bounds keep the fill honest: a small step limit bridges sensor noise
  // between neighbouring pixels, while the reference limit pins every removed
  // pixel to the corner colour it started from — the fill can drift through a
  // gradient but never far from the actual background tone.
  const stepLimit = 12 * 12 * 3;
  const referenceLimit = tolerance * tolerance * 3;
  const seeds = [
    0,
    sourceWidth - 1,
    (sourceHeight - 1) * sourceWidth,
    total - 1,
  ];
  const queue = new Int32Array(total);
  for (const seed of seeds) {
    if (visited[seed]) continue;
    const seedOffset = seed * 4;
    if (data[seedOffset + 3] < 8) continue; // already empty: nothing to clear
    const referenceR = data[seedOffset];
    const referenceG = data[seedOffset + 1];
    const referenceB = data[seedOffset + 2];
    let head = 0;
    let tail = 0;
    visited[seed] = 1;
    queue[tail++] = seed;
    while (head < tail) {
      const index = queue[head++];
      const offset = index * 4;
      const wasTransparent = data[offset + 3] < 8;
      data[offset + 3] = 0;
      const x = index % sourceWidth;
      const y = (index / sourceWidth) | 0;
      const neighbors = [
        x > 0 ? index - 1 : -1,
        x < sourceWidth - 1 ? index + 1 : -1,
        y > 0 ? index - sourceWidth : -1,
        y < sourceHeight - 1 ? index + sourceWidth : -1,
      ];
      for (const neighbor of neighbors) {
        if (neighbor < 0 || visited[neighbor]) continue;
        const n = neighbor * 4;
        // Pre-existing transparency is passable background regardless of colour.
        if (data[n + 3] < 8) {
          visited[neighbor] = 1;
          queue[tail++] = neighbor;
          continue;
        }
        // A popped transparent pixel carries no useful colour; keep stepping
        // from the reference instead so nothing gets pulled in by the gap.
        const dr = data[n] - (wasTransparent ? referenceR : data[offset]);
        const dg = data[n + 1] - (wasTransparent ? referenceG : data[offset + 1]);
        const db = data[n + 2] - (wasTransparent ? referenceB : data[offset + 2]);
        if (dr * dr + dg * dg + db * db > stepLimit) continue;
        const rr = data[n] - referenceR;
        const rg = data[n + 1] - referenceG;
        const rb = data[n + 2] - referenceB;
        if (rr * rr + rg * rg + rb * rb > referenceLimit) continue;
        visited[neighbor] = 1;
        queue[tail++] = neighbor;
      }
    }
  }
  context.putImageData(imageData, 0, 0);
  return canvas;
}

export function renderPixelArt(image: PixelSource, settings: PixelSettings): PixelRender {
  const sourceWidth = (("naturalWidth" in image && image.naturalWidth) || image.width);
  const sourceHeight = (("naturalHeight" in image && image.naturalHeight) || image.height);
  if (!sourceWidth || !sourceHeight) throw new Error("The selected image could not be decoded.");

  const scale = Math.min(1, MAX_OUTPUT_SIDE / Math.max(sourceWidth, sourceHeight));
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));
  const pixelSize = Math.max(2, Math.min(64, Math.round(settings.pixelSize)));
  const gridWidth = Math.max(1, Math.ceil(width / pixelSize));
  const gridHeight = Math.max(1, Math.ceil(height / pixelSize));

  const pixelGrid = document.createElement("canvas");
  pixelGrid.width = gridWidth;
  pixelGrid.height = gridHeight;
  const gridContext = pixelGrid.getContext("2d", { willReadFrequently: true });
  if (!gridContext) throw new Error("Your browser could not create a canvas for this image.");
  gridContext.imageSmoothingEnabled = true;
  gridContext.imageSmoothingQuality = "high";
  gridContext.drawImage(image, 0, 0, sourceWidth, sourceHeight, 0, 0, gridWidth, gridHeight);

  const imageData = gridContext.getImageData(0, 0, gridWidth, gridHeight);
  const data = imageData.data;
  punchColors(data);

  const maxColors = Math.max(2, Math.min(32, Math.round(settings.colorCount)));
  const preset = PRESET_PALETTES[settings.palette];
  const palette: [number, number, number][] = preset
    ? limitPaletteColors(preset, maxColors).map(hexToRgb)
    : medianCutPalette(data, maxColors);

  quantizeGrid(data, gridWidth, gridHeight, palette, settings.dithering);
  gridContext.putImageData(imageData, 0, 0);

  const preview = document.createElement("canvas");
  preview.width = width;
  preview.height = height;
  const previewContext = preview.getContext("2d");
  if (!previewContext) throw new Error("Your browser could not create an export canvas.");
  previewContext.imageSmoothingEnabled = false;
  previewContext.drawImage(pixelGrid, 0, 0, gridWidth, gridHeight, 0, 0, width, height);

  return { preview, pixelGrid, width, height, pixelSize };
}
