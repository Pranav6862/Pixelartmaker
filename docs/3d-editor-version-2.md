# Pixel 3D Editor — Version 2 (saved)

Saved on 2026-12-22 at the user's request: everything about the 3D pixel art editor —
the 3D generation, **Smooth solid**, **Pixel blocks** and every control around them — is
preserved exactly as it looks and works today.

- **Git tag:** `3d-editor-v2` → commit `fc74c4e` (pushed to origin)
- **Status:** this is the reference version. Future changes must not alter the 3D editor's
  look or behavior unless the user explicitly asks for it.

## How to restore / compare

```bash
git checkout 3d-editor-v2 -- components/editor app/3d-pixel-art   # restore the 3D editor files
git diff 3d-editor-v2 -- components/editor                         # see anything that changed since
```

## What version 2 contains

### Where it lives

| Part | File |
| --- | --- |
| 3D scene, controls, downloads | `components/editor/ThreePixelPreview.tsx` |
| Editor shell (Pixels/3D + form switch) | `components/editor/PixelForgeEditor.tsx` |
| Canvas area, hints, loading states | `components/editor/EditorCanvas.tsx` |
| Export panel (mentions GLB, OBJ, STL + PNG render) | `components/editor/ExportPanel.tsx` |
| Public 3D showcase page | `app/3d-pixel-art/page.tsx` |
| Error boundary around 3D scenes | `components/shared/SceneErrorBoundary.tsx` |

### The flow (the "generate 3D" experience)

1. **Convert** — drop an image into the editor, tune pixel size, palette and dithering.
2. **Switch to 3D** — the **Pixels | 3D** switch in the editor toolbar rebuilds the pixel
   result as a rotatable 3D form (`3D` button, disabled until an image is rendered;
   default view is Pixels).
3. **Pick a form** — the **Pixel blocks | Smooth solid** switch next to it
   (default form: **Smooth solid**).
4. **Export** — PNG render of the current angle, or GLB / OBJ / STL.

Helper copy in the canvas (kept verbatim):
- "Pixel blocks rebuild your styled pixels as 3D cubes." /
  "Smooth solid turns your pixel result into a smooth, solid object. Drag to rotate ·
  very large grids are simplified · downloads cover PNG, GLB, OBJ and STL"

### The two 3D forms

- **Pixel blocks** — rebuilds the styled pixels as real cubes (classic voxel look).
  Built as one `InstancedMesh` of beveled `BoxGeometry` cubes with a
  `MeshStandardMaterial` (roughness 0.55, metalness 0.05). Cubes are spaced on a shared
  basis with a bevel. Capped at **20,000 instances** (`MAX_INSTANCES`) — larger grids are
  strided evenly so the view stays smooth.
- **Smooth solid** — the artwork inflated into a closed, smooth object that carries the
  pixel colors as its surface. Built from the artwork's alpha mask (`>= 128` = solid) with
  a **chamfer distance field** driving a bulge, plus closed side walls so the solid is
  sealed from every angle (no see-through rim). Rendered with the artwork texture,
  vertex colors and `DoubleSide`.

Both forms have real depth and hold their silhouette from every angle.

### The 3D view controls (in the scene chrome)

- **Drag to rotate** (OrbitControls, cursor grab/grabbing) + **zoom**.
- **Spin** — gentle idle auto-rotation (on by default, speed 0.8; disabled automatically
  when the user prefers reduced motion).
- **Wireframe** — see the mesh structure; a one-time "Try the wireframe view" nudge
  (Sparkles icon, glass pill) appears for 12 s and stands down once tried.
- **Clay** — flat clay material view.
- **Reset** — restores the camera.
- **Stats chip** — live "N tris · N verts" counts (formatted, tabular numbers).
- **Download 3D ▾** menu — **Save 3D PNG** (render of the current angle),
  **Download .glb** (GLTFExporter, binary), **Download .obj** (OBJExporter),
  **Download .stl** (STLExporter, binary — for 3D printing).
- "Drag to rotate" badge bottom-left; soft gradient background panel
  (`from-charcoal-800 to-charcoal-900`), rounded border.

### Scene behavior and polish

- Three.js is **lazy-loaded** only when the 3D view opens (keeps the editor bundle light);
  three's exporters are imported on demand at download time.
- **Smooth intro**: the scene eases in from a slight angle (skipped under
  `prefers-reduced-motion`).
- **Camera fit**: frames the model using bounds + a rotated-width fit margin at any aspect.
- **Lighting**: ambient + directional lights; optional studio floor: quiet `GridHelper`
  and soft contact shadow under the model (`showFloor`).
- **Safe teardown**: GPU resources disposed on every rebuild (instanced buffers included)
  while keeping the canvas reusable — switching smooth-solid ↔ pixel blocks never breaks
  the WebGL context; mount retries up to 5 frames so "Building 3D…" can't hang.
- **Anime.js** used for the intro tween.

### States and fallbacks

- "Building 3D…" / "Building pixels…" spinner states in the canvas.
- "3D view is unavailable on this device — the 2D preview above still works." fallback,
  plus a last-resort `SceneErrorBoundary` around 3D scenes.
- Error message hint: very large grids are simplified (see 20k instance cap).

### Showcase page (`/3d-pixel-art`)

"3D pixel art creator & maker" — explains What it makes (pixel blocks / smooth solid),
From image to 3D in four steps, Export formats and where they go (GLB → Blender/Unity/
Godot, OBJ → pipelines, STL → 3D printing, PNG → previews), What people make with it,
Privacy (everything runs in the browser), FAQs with FAQ schema, crystal-sword showcase
image (`public/examples/showcase-3d.png`), "Open the 3D maker" CTA → `/pixel-art-editor`.

### Guarantee

The editor core files (`ThreePixelPreview.tsx`, `PixelForgeEditor.tsx`,
`lib/background.ts`) are standing-protected and must never be edited without explicit
user direction. This document plus the `3d-editor-v2` tag extend that protection to the
whole 3D experience as it exists at `fc74c4e`.
