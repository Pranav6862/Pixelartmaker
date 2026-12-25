#!/usr/bin/env node
/**
 * Draws assets/banner.svg — a profile banner whose wordmark is built from real
 * pixel blocks, so it needs no web font and renders identically on GitHub, in
 * an editor preview, and offline.
 *
 * Edit NAME / TAGLINE below, then: node scripts/make-banner.cjs
 */
const fs = require("fs");
const path = require("path");

const NAME = "PRANAV";
const TAGLINE = "PIXEL ART · IMAGE TOOLS · IN THE BROWSER";

// 5x7 pixel font — only the glyphs this banner needs.
const FONT = {
  P: ["1111", "1001", "1001", "1111", "1000", "1000", "1000"],
  R: ["1110", "1001", "1001", "1110", "1010", "1001", "1001"],
  A: ["0110", "1001", "1001", "1111", "1001", "1001", "1001"],
  N: ["1001", "1101", "1101", "1011", "1011", "1001", "1001"],
  V: ["1001", "1001", "1001", "1001", "1001", "0110", "0110"],
  I: ["111", "010", "010", "010", "010", "010", "111"],
  X: ["1001", "1001", "0110", "0110", "0110", "1001", "1001"],
  E: ["1111", "1000", "1000", "1110", "1000", "1000", "1111"],
  L: ["1000", "1000", "1000", "1000", "1000", "1000", "1111"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  K: ["1001", "1010", "1100", "1010", "1001", "1001", "1001"],
  D: ["1110", "1001", "1001", "1001", "1001", "1001", "1110"],
  O: ["0110", "1001", "1001", "1001", "1001", "1001", "0110"],
  S: ["0111", "1000", "1000", "0110", "0001", "0001", "1110"],
  U: ["1001", "1001", "1001", "1001", "1001", "1001", "0110"],
  G: ["0111", "1000", "1000", "1011", "1001", "1001", "0111"],
  " ": ["00", "00", "00", "00", "00", "00", "00"],
  ".": ["00", "00", "00", "00", "00", "00", "11"],
  "·": ["00", "00", "00", "11", "00", "00", "00"],
  "-": ["000", "000", "000", "111", "000", "000", "000"],
};

const CELL = 16;
const GAP = 1; // blank columns between letters
const WIDTH = 1200;
const HEIGHT = 300;

function columnsFor(text) {
  let columns = 0;
  for (const ch of text) {
    const glyph = FONT[ch];
    if (!glyph) throw new Error(`No glyph for "${ch}" — add it to FONT.`);
    columns += glyph[0].length + GAP;
  }
  return columns;
}

function wordmark(text, top, fill) {
  const total = columnsFor(text) * CELL;
  let column = 0;
  let out = "";
  for (const ch of text) {
    const glyph = FONT[ch];
    for (let row = 0; row < glyph.length; row += 1) {
      for (let col = 0; col < glyph[row].length; col += 1) {
        if (glyph[row][col] !== "1") continue;
        const x = Math.round((WIDTH - total) / 2) + (column + col) * CELL;
        out += `<rect x="${x}" y="${top + row * CELL}" width="${CELL - 2}" height="${CELL - 2}" fill="${fill}"/>`;
      }
    }
    column += glyph[0].length + GAP;
  }
  return { svg: out, width: total };
}

const name = wordmark(NAME, 74, "url(#accent)");
const nameBottom = 74 + 7 * CELL;

// A dashed underline of pixel blocks, echoing a selection marquee.
const dashCount = Math.floor(name.width / (CELL * 2));
const dashStart = Math.round((WIDTH - dashCount * CELL * 2 + CELL) / 2);
let underline = "";
for (let i = 0; i < dashCount; i += 1) {
  underline += `<rect x="${dashStart + i * CELL * 2}" y="${nameBottom + 22}" width="${CELL}" height="4" fill="#3ddc97" opacity="${0.35 + (i % 3) * 0.18}"/>`;
}

// Corner accents — four small pixel clusters so the wide banner is not empty.
const corners = [
  [40, 40],
  [WIDTH - 40 - CELL * 2, 40],
  [40, HEIGHT - 40 - CELL * 2],
  [WIDTH - 40 - CELL * 2, HEIGHT - 40 - CELL * 2],
]
  .map(
    ([x, y]) =>
      `<rect x="${x}" y="${y}" width="${CELL - 2}" height="${CELL - 2}" fill="#38c7d5" opacity="0.5"/>` +
      `<rect x="${x + CELL}" y="${y + CELL}" width="${CELL - 2}" height="${CELL - 2}" fill="#3ddc97" opacity="0.3"/>`,
  )
  .join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${NAME} — ${TAGLINE}">
  <defs>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#38c7d5"/>
      <stop offset="100%" stop-color="#3ddc97"/>
    </linearGradient>
    <pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse">
      <path d="M26 0H0V26" fill="none" stroke="#ffffff" stroke-opacity="0.05" stroke-width="1"/>
    </pattern>
    <radialGradient id="glow" cx="0.5" cy="0" r="0.85">
      <stop offset="0%" stop-color="#38c7d5" stop-opacity="0.15"/>
      <stop offset="60%" stop-color="#38c7d5" stop-opacity="0.02"/>
      <stop offset="100%" stop-color="#38c7d5" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#0b0f0e"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#grid)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)"/>
  <rect x="0" y="0" width="${WIDTH}" height="3" fill="url(#accent)"/>
  ${corners}
  ${name.svg}
  ${underline}
  <text x="${WIDTH / 2}" y="${HEIGHT - 50}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="19" letter-spacing="2.5" fill="#7e968d">${TAGLINE}</text>
</svg>
`;

const out = path.join(__dirname, "..", "assets", "banner.svg");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, svg);
console.log(`Wrote ${out} (${WIDTH}x${HEIGHT}, ${svg.length} bytes)`);
