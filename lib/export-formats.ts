/**
 * Export artifact builders shared by the export panel and scripts/verify-exports.ts.
 * Pure functions over a finished PixelRender: no download glue, no state.
 */
import type { PixelRender, PixelSettings } from "./pixel-art";

export type CodeLanguage = "css" | "html" | "js" | "svg" | "python" | "p5";

export function safeBaseName(name: string) {
  return name.replace(/\.[^.]+$/, "").trim().replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "") || "pixel-art-garden";
}

export function pixelGridToSvg(render: PixelRender): string {
  const grid = render.pixelGrid;
  const context = grid.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Could not read the pixel grid for SVG export.");
  const { width, height } = grid;
  const data = context.getImageData(0, 0, width, height).data;
  const pixelCount = width * height;
  const header = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${render.width}" height="${render.height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">`;

  // Keep very detailed art lightweight: a standards-compliant SVG can embed the PNG result.
  if (pixelCount > 40_000) {
    return `${header}\n  <image width="${width}" height="${height}" href="${render.preview.toDataURL("image/png")}" preserveAspectRatio="none"/>\n</svg>`;
  }

  const paths = new Map<string, { color: string; opacity: number; commands: string[] }>();
  for (let y = 0; y < height; y += 1) {
    let x = 0;
    while (x < width) {
      const offset = (y * width + x) * 4;
      const alpha = data[offset + 3];
      if (alpha === 0) { x += 1; continue; }
      const color = `#${[data[offset], data[offset + 1], data[offset + 2]].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
      const key = `${color}:${alpha}`;
      let run = 1;
      while (x + run < width) {
        const next = (y * width + x + run) * 4;
        if (data[next + 3] !== alpha || data[next] !== data[offset] || data[next + 1] !== data[offset + 1] || data[next + 2] !== data[offset + 2]) break;
        run += 1;
      }
      const group = paths.get(key) ?? { color, opacity: alpha / 255, commands: [] };
      group.commands.push(`M${x} ${y}h${run}v1h-${run}z`);
      paths.set(key, group);
      x += run;
    }
  }

  const body = Array.from(paths.values()).map(({ color, opacity, commands }) => {
    const alphaAttribute = opacity < 0.999 ? ` fill-opacity="${opacity.toFixed(3)}"` : "";
    return `  <path fill="${color}"${alphaAttribute} d="${commands.join("")}"/>`;
  }).join("\n");
  return `${header}\n${body}\n</svg>`;
}

/** Composites finished renders into the 2 × 2 four-palette comparison sheet. */
export function compositePaletteSheet(frames: PixelRender[]): HTMLCanvasElement {
  const first = frames[0];
  const scale = Math.min(1, 1024 / Math.max(first.width, first.height));
  const tileWidth = Math.max(1, Math.round(first.width * scale));
  const tileHeight = Math.max(1, Math.round(first.height * scale));
  const sheet = document.createElement("canvas");
  sheet.width = tileWidth * 2;
  sheet.height = tileHeight * 2;
  const context = sheet.getContext("2d");
  if (!context) throw new Error("Could not create the sprite sheet.");
  context.imageSmoothingEnabled = false;
  frames.forEach((frame, index) => {
    const x = (index % 2) * tileWidth;
    const y = Math.floor(index / 2) * tileHeight;
    context.drawImage(frame.preview, x, y, tileWidth, tileHeight);
  });
  return sheet;
}

export function makeCode(language: CodeLanguage, render: PixelRender, settings: PixelSettings): string {
  const pngData = render.preview.toDataURL("image/png");
  const svg = pixelGridToSvg(render);
  const pythonDither = settings.dithering === "floyd-steinberg" ? "Image.Dither.FLOYDSTEINBERG" : "Image.Dither.NONE";

  switch (language) {
    case "css":
      return `.pixel-art-garden {\n  display: block;\n  width: ${render.width}px;\n  height: auto;\n  aspect-ratio: ${render.width} / ${render.height};\n  background: center / contain no-repeat url("${pngData}");\n  image-rendering: pixelated;\n}`;
    case "html":
      return `<!doctype html>\n<meta charset="utf-8">\n<title>Pixel Art Garden artwork</title>\n<canvas id="pixel-art" aria-label="Pixel art"></canvas>\n<script>\n  const image = new Image();\n  image.onload = () => {\n    const canvas = document.querySelector('#pixel-art');\n    canvas.width = image.naturalWidth;\n    canvas.height = image.naturalHeight;\n    canvas.style.maxWidth = '100%';\n    canvas.getContext('2d').drawImage(image, 0, 0);\n  };\n  image.src = '${pngData}';\n</script>`;
    case "js":
      return `// Pixel Art Garden output (${render.width} × ${render.height})\nconst image = new Image();\nimage.onload = () => {\n  const canvas = document.querySelector('#pixel-art');\n  if (!canvas) throw new Error('Add a canvas with id="pixel-art" first.');\n  canvas.width = ${render.width};\n  canvas.height = ${render.height};\n  const context = canvas.getContext('2d');\n  context.imageSmoothingEnabled = false;\n  context.drawImage(image, 0, 0);\n};\nimage.src = '${pngData}';`;
    case "svg":
      return svg;
    case "python":
      return `# Pixel Art Garden-style pixelation. Install Pillow with: pip install Pillow\nfrom PIL import Image\n\nPIXEL_SIZE = ${settings.pixelSize}\nCOLOR_LIMIT = ${settings.colorCount}\nDITHER = ${pythonDither}\nsource = Image.open("input.png").convert("RGBA")\nwidth, height = source.size\ngrid_size = (max(1, width // PIXEL_SIZE), max(1, height // PIXEL_SIZE))\nsmall_rgb = source.convert("RGB").resize(grid_size, Image.Resampling.BOX)\npalette_image = small_rgb.quantize(colors=COLOR_LIMIT, method=Image.Quantize.MEDIANCUT, dither=DITHER)\noutput = palette_image.convert("RGB").resize(source.size, Image.Resampling.NEAREST).convert("RGBA")\noutput.putalpha(source.getchannel("A").resize(source.size, Image.Resampling.NEAREST))\noutput.save("pixel-art.png")`;
    case "p5":
      return `// Add p5.js to your page before this sketch.\nlet pixelArtGardenImage;\nfunction preload() {\n  pixelArtGardenImage = loadImage('${pngData}');\n}\nfunction setup() {\n  pixelDensity(1);\n  createCanvas(${render.width}, ${render.height});\n  noSmooth();\n  image(pixelArtGardenImage, 0, 0);\n}`;
  }
}
