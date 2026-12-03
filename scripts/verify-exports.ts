/**
 * Export output verification (no browser needed):
 *   npm run verify:exports
 *
 * Produces real bytes for every download path through the same builders the
 * export panel uses: PNG (opaque + transparent), the four-palette palette
 * sheet, SVG artwork and all six code formats.
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync } from "node:fs";
import { renderPixelArt, type PixelSettings, type PixelSource } from "../lib/pixel-art.ts";
import { compositePaletteSheet, makeCode, pixelGridToSvg, safeBaseName, type CodeLanguage } from "../lib/export-formats.ts";

let failures = 0;
function check(condition: boolean, label: string) {
  if (!condition) failures += 1;
  console.log(`${condition ? "ok " : "FAIL"} ${label}`);
}

// The pixel engine and sheet composer draw through DOM canvases; provide the
// same surface backed by node canvases so every export path runs end to end.
(globalThis as Record<string, unknown>).document = {
  createElement: (tag: string) => {
    if (tag !== "canvas") throw new Error(`Unexpected element request: ${tag}`);
    return createCanvas(1, 1);
  },
};

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function pngBytes(canvas: { toBuffer(mime: string): Buffer }): Buffer {
  const buffer = canvas.toBuffer("image/png");
  check(buffer.subarray(0, 8).equals(PNG_SIGNATURE), "PNG signature is valid");
  return buffer;
}

const settings: PixelSettings = { pixelSize: 6, colorCount: 16, palette: "Original", dithering: "floyd-steinberg" };

if (!existsSync("tests/fixtures/sample.png")) {
  console.error("Missing tests/fixtures/sample.png");
  process.exit(1);
}

const image = (await loadImage("tests/fixtures/sample.png")) as unknown as PixelSource;

// 1. Download PNG / Share artwork: real PNG from the finished render.
const render = renderPixelArt(image, settings);
check(render.width > 0 && render.height > 0 && render.preview.width === render.width, `render is ${render.width}x${render.height} with matching preview`);
check(render.pixelGrid.width === Math.ceil(render.width / settings.pixelSize) && render.pixelGrid.height === Math.ceil(render.height / settings.pixelSize), "pixel grid matches the 6px block size");
const png = pngBytes(render.preview as unknown as { toBuffer(mime: string): Buffer });
check(png.length > 200, `PNG download carries real data (${png.length} bytes)`);

// 2. Transparent PNG: alpha survives the conversion pipeline.
const source = createCanvas(64, 64);
const sourceContext = source.getContext("2d");
sourceContext.fillStyle = "#e11d48";
sourceContext.fillRect(0, 0, 32, 64);
sourceContext.clearRect(32, 0, 32, 64);
const transparentRender = renderPixelArt(source as unknown as PixelSource, { pixelSize: 4, colorCount: 32, palette: "Original", dithering: "off" });
const transparentContext = transparentRender.preview.getContext("2d")!;
const transparentData = transparentContext.getImageData(0, 0, transparentRender.width, transparentRender.height).data;
let opaqueLeft = true;
let clearRight = true;
for (let y = 0; y < transparentRender.height; y += 1) {
  for (let x = 0; x < transparentRender.width; x += 1) {
    const alpha = transparentData[(y * transparentRender.width + x) * 4 + 3];
    if (x < transparentRender.width / 2 && alpha === 0) opaqueLeft = false;
    if (x >= transparentRender.width / 2 && alpha !== 0) clearRight = false;
  }
}
check(opaqueLeft, "transparent export keeps drawn pixels opaque");
check(clearRight, "transparent export keeps background pixels alpha 0");

// 3. Palette sheet: the four palettes rendered and tiled into one PNG.
const palettes = ["Original", "Game Boy", "SNES-inspired", "Warm"] as const;
const frames = palettes.map((palette) => renderPixelArt(image, { ...settings, palette }));
const sheet = compositePaletteSheet(frames);
check(sheet.width === 2 * Math.max(1, Math.round(render.width * Math.min(1, 1024 / Math.max(render.width, render.height)))) && sheet.height > 0, `palette sheet is a 2x2 tile grid (${sheet.width}x${sheet.height})`);
const sheetPng = pngBytes(sheet as unknown as { toBuffer(mime: string): Buffer });
check(sheetPng.length > png.length / 2, `palette sheet carries real data (${sheetPng.length} bytes)`);

// 4. SVG artwork: valid standalone document with crisp blocks.
const svg = pixelGridToSvg(render);
check(svg.startsWith("<?xml version=\"1.0\" encoding=\"UTF-8\"?>") && svg.trimEnd().endsWith("</svg>"), "SVG is a complete standalone document");
check(svg.includes('viewBox="0 0 ') && svg.includes('shape-rendering="crispEdges"'), "SVG uses the pixel-grid viewBox and crisp edges");
check(svg.includes("<path ") || svg.includes("<image "), "SVG contains the pixel artwork");

// 5. Code outputs: each generator emits its target language.
const codeExpectations: Record<CodeLanguage, string> = {
  css: "image-rendering: pixelated",
  html: "<canvas id=\"pixel-art\"",
  js: "context.imageSmoothingEnabled = false;",
  svg: "</svg>",
  python: "from PIL import Image",
  p5: "function preload()",
};
for (const [language, token] of Object.entries(codeExpectations) as [CodeLanguage, string][]) {
  const code = makeCode(language, render, settings);
  check(code.includes(token), `code export "${language}" contains ${token}`);
  check(code.length > 120, `code export "${language}" is a full snippet (${code.length} chars)`);
}

// 6. Download names are safe for any uploaded filename.
check(safeBaseName("My Photo (final) v2.png") === "My-Photo-final-v2", "download names are slugified");
check(safeBaseName("") === "pixel-art-garden", "empty names fall back to a safe default");

if (failures > 0) {
  console.log(`Output verification failed: ${failures} assertion(s).`);
  process.exit(1);
}
console.log("All export output checks passed.");
