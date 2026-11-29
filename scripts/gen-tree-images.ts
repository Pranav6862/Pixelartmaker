/**
 * Generates the hero tree PNG variants from the shared pixel-tree map:
 *   node --experimental-strip-types scripts/gen-tree-images.ts
 *   for f in /tmp/tree-*.mvg; do convert -size 180x180 xc:none -draw "@$f" \
 *     "public/tree/$(basename "$f" .mvg | sed "s/^tree-//").png"; done
 * The art is identical to the retired 3D hero (same map, same palettes).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { TREE_MAP, TREE_PALETTES, cellHex } from "../lib/pixel-tree.ts";

const CELL = 12;
mkdirSync("public/tree", { recursive: true });

for (const spec of TREE_PALETTES) {
  const ops: string[] = [];
  TREE_MAP.forEach((row, y) => {
    row.split("").forEach((cell, x) => {
      const kind = Number(cell);
      if (kind === 0) return;
      const x1 = (x + 0.06) * CELL;
      const y1 = (y + 0.06) * CELL;
      const x2 = x1 + 0.88 * CELL;
      const y2 = y1 + 0.88 * CELL;
      const r = 0.12 * CELL;
      ops.push(`fill '${cellHex(spec, kind)}' roundrectangle ${x1},${y1} ${x2},${y2} ${r},${r}`);
    });
  });
  const name = spec.id.toLowerCase().replace(/[^a-z]+/g, "");
  writeFileSync(`/tmp/tree-${name}.mvg`, ops.join("\n"));
  console.log(`${name}: ${TREE_MAP[0].length * CELL}x${TREE_MAP.length * CELL}`);
}
