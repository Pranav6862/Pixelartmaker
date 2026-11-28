"use client";

import { TREE_MAP, TREE_PALETTES, cellHex } from "@/lib/pixel-tree";

interface PixelTreeSvgProps {
  paletteIndex: number;
  className?: string;
}

/**
 * Static fallback for the hero tree: the same art map drawn as SVG blocks.
 * Used when WebGL is unavailable or the 3D scene fails. Palette changes
 * animate through CSS fill transitions, so the chip interaction survives.
 */
export default function PixelTreeSvg({ paletteIndex, className = "" }: PixelTreeSvgProps) {
  const spec = TREE_PALETTES[paletteIndex] ?? TREE_PALETTES[0];
  const rows = TREE_MAP.length;
  const cols = TREE_MAP[0].length;

  return (
    <svg
      viewBox={`0 0 ${cols} ${rows}`}
      role="img"
      aria-label="Pixel-art tree preview that recolors with each palette"
      className={`h-full w-full ${className}`}
      shapeRendering="crispEdges"
    >
      {TREE_MAP.map((row, y) =>
        row.split("").map((cell, x) => {
          const kind = Number(cell);
          if (kind === 0) return null;
          return (
            <rect
              key={`${x}-${y}`}
              x={x + 0.06}
              y={y + 0.06}
              width={0.88}
              height={0.88}
              rx={0.12}
              fill={cellHex(spec, kind)}
              style={{ transition: "fill 450ms ease" }}
            />
          );
        }),
      )}
    </svg>
  );
}
