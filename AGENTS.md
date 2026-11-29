## Do not break the 3D (three.js / anime.js) — protected surface

The editor 3D preview (`components/editor/ThreePixelPreview.tsx`) is a user-facing highlight. (The hero centerpiece is static palette-swap PNGs generated from `lib/pixel-tree.ts` — see `scripts/gen-tree-images.ts` — so the landing page loads no WebGL.) Run `npm run verify:3d` after touching anything near them; it encodes every regression below and must stay green.

Invariants (each one broke once — that is why the guard exists):

1. **Never set `vertexColors: true`** on materials in InstancedMesh scenes. Per-instance colors (`setColorAt`) work without it; enabling it on geometry without a `color` attribute renders every cube **black** (three's shader multiplies by the missing attribute).
2. **Always `cancelAnimationFrame` and `.dispose()`** geometry, material, mesh and renderer on unmount. A leaked loop keeps rendering to a dead context.
3. **anime.js is v4**: `import { animate } from "animejs"`, params use `ease` (not `easing`). The v3 path `animejs/lib/anime.es.js` and the default-export API do not exist in v4.
4. **Fallbacks are mandatory**: any three.js failure must degrade to a friendly message — never a blank panel or a crashed page. `SceneErrorBoundary` wraps both usages as a last resort.
5. **Keep `image-rendering: pixelated`** (`.pixelated-canvas` in `styles/globals.css`) on every canvas that displays quantized output. Without it the CSS-scaled preview blurs the pixel art — the original "it just blurs the picture" bug.
6. **Respect `prefers-reduced-motion`** in both scenes (no idle sway / entrance when requested).

Related guards: `npm run verify:pipeline` checks the quantization/dithering math in `lib/pixel-art.ts`. Both run together via `npm run verify`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
