# Future Roadmap — Traffic & Tool Features

_Plan captured 2026-12-22. Everything below was scoped during the traffic-features research pass and deliberately deferred; the exact findings are preserved here so the analysis does not have to be repeated._

## 1. On-device AI image upscaler (flagship — "the one worth building")

**Status:** planned, not built. **Priority:** highest of the deferred set.

**Why (findings, verbatim sources):**

- AI image upscaling market ≈ **$8B in 2026, growing 27.8% CAGR** (morphed.app/stats/ai-image-upscaling-statistics; econmarketresearch.com/industry-report/ai-image-upscaler-market).
- Upscaling is the **most common creative-AI use case**; **35% of users cite data-privacy concerns** with cloud tools (same sources) — our entire positioning is "runs in your browser", so this is a natural fit.
- Market consolidation: **Adobe bought Topaz (Jun 2026)**, **Freepik renamed itself Magnific (Apr 2026)**; Google ships no general-purpose upscaler (theairankings.com/best-ai-image-upscaler/).
- Competitor tool hubs (mcstumble.com/tools, skycally.com/tools, tools.devriq.in/all-tools/, wavespeed.ai/free-tools) all list AI upscaling as a headline tool.

**How:**

- Model: Real-ESRGAN (or similar compact ESRGAN variant) exported to ONNX.
- Runtime: `onnxruntime-web` (already a dependency, used by the background remover — CSP, wasm, progress plumbing all solved in PR #124).
- 2× and 4× modes ("Fast"/"High quality" dichotomy like the background remover), chunked tiled inference to avoid canvas memory blowups, model download progress bar reusing the PR #124 `fetch:*` pattern.
- Effort: **medium-high**. This is the one worth building.

## 2. OCR — text from images (tesseract.js)

**Status:** planned. **Priority:** medium.

- `tesseract.js` runs in-browser with WASM + worker; language packs download on demand (like the imgly CDN pattern).
- Privacy story is the differentiator vs cloud OCR sites.
- UI: paste/drop image → selectable text output + per-word boxes overlay; copy/download TXT.
- Complements the form-photo cluster (extract text from scanned certificates).

## 3. Craft tools (the maker cluster)

**Status:** planned. **Priority:** lower, but each is a niche SERP with dedicated audiences.

- **Cross-stitch / Perler bead pattern maker** — image → grid pattern with symbol/color legend and bead counts (DMC palette).
- **Lithophane generator** — image → STL/GLB (the STL/GLB export pipeline from `app/3d-pixel-art` is reusable). Never touch the 3D editor itself for this; build a separate route.
- **Sprite-sheet maker** — combine frames into sprite strips/sheets with padding and JSON metadata (game-audience crossover with pixel art).
- **Palette generator** — extract dominant colors from an image into an editable palette; export ASE/CSS (cross-links to pixel-art palettes guide).

## 4. Complete Professional UI/UX Audit and Improvement (deferred full audit)

**Status:** deferred by user decision — "after we implement all" (i.e. after the traffic-feature package). When run, it should cover:

- Systematic pass over every route for spacing rhythm, hierarchy, contrast, empty/error/loading states.
- Mobile ergonomics audit of the tool panels (sliders, dropzones, results).
- Accessibility sweep: focus-visible coverage, aria-current consistency, keyboard flows of every tablist.
- Performance audit: bundle weight per route (qrcode lib lands only on `/qr-code-generator` — verify), image payload, font loading.
- Consistency sweep across the three templates (workspace pages, landing pages, guides).

## Decisions that shaped this document

- **Meme generator: rejected.** Do not build.
- Compression-to-KB landing pages, format-pair pages, India form-photo content cluster, QR generator and watermark tool were approved and **shipped** (see the traffic-features PR).
- Standing constraints still apply: never touch `components/editor/ThreePixelPreview.tsx`, `app/3d-pixel-art/page.tsx`, `components/editor/PixelForgeEditor.tsx`, or `.glass-surface`; no neon glow ("ai slop"); keep the `Target size` control.
