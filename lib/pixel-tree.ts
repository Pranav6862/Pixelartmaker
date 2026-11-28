/**
 * Shared data for the hero pixel tree (three.js voxel scene + SVG fallback).
 * Kept free of three.js imports so fallbacks never pull the 3D bundle.
 *
 * 15×15 art map. 0 = empty, 1–4 = leaf shades (dark→highlight), 5–6 = trunk, 7 = ground.
 */
export const TREE_MAP = [
  ".....11111.....",
  "...111222211...",
  "..112223322211.",
  ".1122334432211.",
  ".1123344433211.",
  ".1122334432211.",
  "..112233322111.",
  "...112222211...",
  ".....11222.....",
  ".....55565.....",
  ".....55565.....",
  ".....55565.....",
  "....555565.....",
  "...55..55565...",
  "..55...555565..",
];

export interface TreePaletteSpec {
  id: string;
  leaves: string[]; // dark → highlight, 4 entries
  trunk: string[]; // dark → light, 2 entries
  ground: string;
}

export const TREE_PALETTES: TreePaletteSpec[] = [
  {
    id: "GAME BOY",
    leaves: ["#0f380f", "#306230", "#8bac0f", "#9bbc0f"],
    trunk: ["#306230", "#8bac0f"],
    ground: "#0f380f",
  },
  {
    id: "SNES",
    leaves: ["#3e765c", "#86a56f", "#b8d3c1", "#f4ead0"],
    trunk: ["#9b775e", "#e8d7a4"],
    ground: "#3e765c",
  },
  {
    id: "CYBERPUNK",
    leaves: ["#075b69", "#08aab5", "#8ce3cd", "#f0e8cd"],
    trunk: ["#10191d", "#d75d55"],
    ground: "#10191d",
  },
  {
    id: "GHIBLI",
    leaves: ["#2e5d45", "#4e8b5e", "#7cb98a", "#b8f0c0"],
    trunk: ["#5e4632", "#8b6b4a"],
    ground: "#2e5d45",
  },
];

/** Map an art-map cell kind (1–7) to its hex color for a given palette. */
export function cellHex(spec: TreePaletteSpec, kind: number): string {
  switch (kind) {
    case 1: return spec.leaves[0];
    case 2: return spec.leaves[1];
    case 3: return spec.leaves[2];
    case 4: return spec.leaves[3];
    case 5: return spec.trunk[0];
    case 6: return spec.trunk[1];
    default: return spec.ground;
  }
}
