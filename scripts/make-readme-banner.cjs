// Generates docs/readme/banner.svg.
// The wordmark is drawn from real pixel blocks (no web font), so it renders
// identically on GitHub, in an editor preview and offline.
const fs = require("fs");

const FONT = {
  P: ["1111", "1001", "1001", "1111", "1000", "1000", "1000"],
  I: ["111", "010", "010", "010", "010", "010", "111"],
  X: ["1001", "1001", "0110", "0110", "0110", "1001", "1001"],
  E: ["1111", "1000", "1000", "1110", "1000", "1000", "1111"],
  L: ["1000", "1000", "1000", "1000", "1000", "1000", "1111"],
  A: ["0110", "1001", "1001", "1111", "1001", "1001", "1001"],
  R: ["1110", "1001", "1001", "1110", "1010", "1001", "1001"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  K: ["1001", "1010", "1100", "1010", "1001", "1001", "1001"],
};

const CELL = 12;
const GAP = 1; // blank columns between letters
const SPACE = 2; // blank columns for a word space
const X0 = 48;
const Y0 = 76;

const text = "PIXEL ART MAKER";
const accentFrom = text.indexOf("MAKER"); // letters of MAKER get the gradient

function widthOf(str) {
  let columns = 0;
  for (const ch of str) {
    if (ch === " ") {
      columns += SPACE;
      continue;
    }
    columns += FONT[ch][0].length + GAP;
  }
  return columns * CELL;
}

let pixels = "";
let column = 0;
let index = 0;
for (const ch of text) {
  if (ch === " ") {
    column += SPACE;
    index += 1;
    continue;
  }
  const glyph = FONT[ch];
  const fill = index >= accentFrom ? "url(#accent)" : "#f2f6f3";
  for (let row = 0; row < glyph.length; row += 1) {
    for (let col = 0; col < glyph[row].length; col += 1) {
      if (glyph[row][col] !== "1") continue;
      const x = X0 + (column + col) * CELL;
      const y = Y0 + row * CELL;
      pixels += `<rect x="${x}" y="${y}" width="${CELL - 2}" height="${CELL - 2}" fill="${fill}"/>`;
    }
  }
  column += glyph[0].length + GAP;
  index += 1;
}

const textWidth = widthOf(text);
const WIDTH = Math.max(1200, X0 * 2 + textWidth + 300);
const HEIGHT = 300;

// Isometric cube — the 3D pixel model motif.
const cx = X0 + textWidth + 154;
const cy = Y0 + 52;
const s = 58;
const cube = `
  <polygon points="${cx},${cy - s} ${cx + s},${cy - s / 2} ${cx},${cy} ${cx - s},${cy - s / 2}" fill="#38c7d5"/>
  <polygon points="${cx - s},${cy - s / 2} ${cx},${cy} ${cx},${cy + s} ${cx - s},${cy + s / 2}" fill="#25818c"/>
  <polygon points="${cx + s},${cy - s / 2} ${cx},${cy} ${cx},${cy + s} ${cx + s},${cy + s / 2}" fill="#3ddc97"/>
  <polyline points="${cx},${cy - s} ${cx + s},${cy - s / 2} ${cx + s},${cy + s / 2} ${cx},${cy + s} ${cx - s},${cy + s / 2} ${cx - s},${cy - s / 2} ${cx},${cy - s}"
    fill="none" stroke="#0b0f0e" stroke-width="3"/>`;

// Three-step dither ramp, echoing the palette-reduction control.
const ramp = [14, 22, 30]
  .map((width, i) => `<rect x="${cx - 14}" y="${cy + s + 28 + i * 13}" width="${width}" height="9" fill="#38c7d5" opacity="${0.32 + i * 0.24}"/>`)
  .join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Pixel Art Maker — turn an image into pixel art, preview it in 3D, export PNG, SVG or code. Everything runs in the browser.">
  <defs>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#38c7d5"/>
      <stop offset="100%" stop-color="#3ddc97"/>
    </linearGradient>
    <pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse">
      <path d="M26 0H0V26" fill="none" stroke="#ffffff" stroke-opacity="0.05" stroke-width="1"/>
    </pattern>
    <radialGradient id="glow" cx="0.12" cy="0.05" r="0.95">
      <stop offset="0%" stop-color="#38c7d5" stop-opacity="0.16"/>
      <stop offset="60%" stop-color="#38c7d5" stop-opacity="0.02"/>
      <stop offset="100%" stop-color="#38c7d5" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#0b0f0e"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#grid)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)"/>
  <rect x="0" y="0" width="${WIDTH}" height="3" fill="url(#accent)"/>
  ${pixels}
  ${cube}
  ${ramp}
  <text x="${X0 + 2}" y="${HEIGHT - 44}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="16" letter-spacing="2.6" fill="#7e968d">IMAGE TO PIXEL ART · ROTATABLE 3D · 14 TOOLS · NOTHING UPLOADED</text>
</svg>
`;

fs.mkdirSync("docs/readme", { recursive: true });
fs.writeFileSync("docs/readme/banner.svg", svg);
console.log("banner", WIDTH + "x" + HEIGHT, svg.length, "bytes", "text width", textWidth);
