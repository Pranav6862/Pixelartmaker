/**
 * Regression guard for the three.js / anime.js surfaces. Run:
 *   npm run verify:3d
 * (or `node --experimental-strip-types scripts/verify-3d.ts`)
 *
 * Each check encodes a bug that actually happened or a contract the 3D relies
 * on. If one fails, fix the code — do NOT delete the check.
 */
import { existsSync, readFileSync } from "node:fs";
import { createVoxelSurfaceData, voxelOccupancyFromRgba } from "../lib/voxel-surface.ts";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) {
    console.log(`  ok  ${name}`);
  } else {
    failures += 1;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function read(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

/** Strip comments so checks match real code, not explanatory prose. */
function code(path: string): string {
  return read(path).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
}

const threePreview = code("components/editor/ThreePixelPreview.tsx");
const voxelSurface = code("lib/voxel-surface.ts");
const scrollAnimations = code("components/shared/ScrollAnimations.tsx");
const editorCanvas = code("components/editor/EditorCanvas.tsx");
const hero = code("components/marketing/Hero.tsx");
const globals = read("styles/globals.css");
const pkg = JSON.parse(read("package.json"));

console.log("dependencies");
check("three is a dependency", Boolean(pkg.dependencies?.three));
check("animejs is a dependency", Boolean(pkg.dependencies?.animejs));

console.log("three.js scene contracts");
for (const [name, source] of [["ThreePixelPreview", threePreview]] as const) {
  // Regression: vertexColors:true on geometry without a color attribute renders
  // every InstancedMesh cube black (three r1xx shader chunks multiply by the
  // missing attribute). Per-instance setColorAt works without it.
  check(`${name}: vertexColors only with a geometry color attribute (black-cube regression)`, !/vertexColors/.test(source) || /setAttribute\("color"/.test(source));
  check(`${name}: runtime voxel mesh uses one boundary-only BufferGeometry`, source.includes("createVoxelSurfaceData") && source.includes("new Mesh(geometry, voxelMaterial)") && voxelSurface.includes("if (!isSolid(x, y"));
  check(`${name}: no instanced or stacked voxel geometry path remains`, !source.includes("InstancedMesh") && !/depthSteps|layers/.test(source));
  check(`${name}: voxel occupancy uses alpha > 128`, voxelSurface.includes("rgba[i * 4 + 3] > 128"));
  check(`${name}: voxel surface has front and back caps`, voxelSurface.includes("zFront") && voxelSurface.includes("zBack"));
  check(`${name}: cancels requestAnimationFrame on unmount`, source.includes("cancelAnimationFrame"));
  check(`${name}: disposes GPU resources`, /\.dispose\(\)/.test(source));
  check(`${name}: respects prefers-reduced-motion`, source.includes("prefers-reduced-motion"));
  check(`${name}: has a failure fallback (try/catch or webglFailed)`, source.includes("webglFailed") || source.includes("catch"));
}

console.log("voxel surface geometry");
check("alpha 128 remains transparent and 129 is solid", voxelOccupancyFromRgba(Uint8Array.from([0, 0, 0, 128, 0, 0, 0, 129]), 2).join(",") === "0,1");
function voxelCase(name: string, width: number, height: number, occupancy: number[], pixels: number[][], expectedFaces: number, expectedSides: number) {
  const solid = Uint8Array.from(occupancy);
  const rgba = new Uint8Array(width * height * 4);
  pixels.forEach((rgb, i) => rgba.set([...rgb, 255], i * 4));
  const { positions, colors } = createVoxelSurfaceData(width, height, 2, 4, solid, rgba);
  const faceCount = positions.length / 18;
  check(`${name}: expected boundary quad count`, faceCount === expectedFaces, `got ${faceCount}`);
  const seen = new Set<string>();
  let sides = 0;
  let correctWinding = true;
  let onlyCapDepths = true;
  let matchingVertexColors = true;
  let centerCapCount = 0;
  for (let f = 0; f < faceCount; f++) {
    const base = f * 18;
    const a = [positions[base], positions[base + 1], positions[base + 2]];
    const b = [positions[base + 3], positions[base + 4], positions[base + 5]];
    const c = [positions[base + 6], positions[base + 7], positions[base + 8]];
    const ab = b.map((v, i) => v - a[i]);
    const ac = c.map((v, i) => v - a[i]);
    const normal = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const isCap = Math.abs(normal[2]) > 0;
    if (!isCap) sides++;
    const center = [0, 1, 2].map((axis) => (positions[base + axis] + positions[base + 3 + axis] + positions[base + 6 + axis] + positions[base + 9 + axis]) / 4);
    if (isCap) {
      if ((a[2] > 0 && normal[2] <= 0) || (a[2] < 0 && normal[2] >= 0)) correctWinding = false;
    } else {
      let nearestCell = -1;
      let nearestDistance = Infinity;
      for (let cell = 0; cell < solid.length; cell++) if (solid[cell]) {
        const cellX = ((cell % width) - width / 2 + 0.5) * 2;
        const cellY = (height / 2 - Math.floor(cell / width) - 0.5) * 2;
        const distance = Math.abs(center[0] - cellX) + Math.abs(center[1] - cellY);
        if (distance < nearestDistance) { nearestDistance = distance; nearestCell = cell; }
      }
      const cellX = ((nearestCell % width) - width / 2 + 0.5) * 2;
      const cellY = (height / 2 - Math.floor(nearestCell / width) - 0.5) * 2;
      if (normal[0] * (center[0] - cellX) + normal[1] * (center[1] - cellY) <= 0) correctWinding = false;
    }
    const p2 = [positions[base + 9], positions[base + 10], positions[base + 11]];
    const q2 = [positions[base + 12], positions[base + 13], positions[base + 14]];
    const r2 = [positions[base + 15], positions[base + 16], positions[base + 17]];
    const u = q2.map((value, i) => value - p2[i]);
    const v = r2.map((value, i) => value - p2[i]);
    const secondNormal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (normal[0] * secondNormal[0] + normal[1] * secondNormal[1] + normal[2] * secondNormal[2] <= 0) correctWinding = false;
    for (let v = 0; v < 6; v++) {
      const z = positions[base + v * 3 + 2];
      if (z !== 2 && z !== -2) onlyCapDepths = false;
      if (v > 0 && (colors[(base / 3 + v) * 3] !== colors[(base / 3) * 3] || colors[(base / 3 + v) * 3 + 1] !== colors[(base / 3) * 3 + 1] || colors[(base / 3 + v) * 3 + 2] !== colors[(base / 3) * 3 + 2])) matchingVertexColors = false;
    }
    if (isCap && Math.abs(center[0]) < 0.001 && Math.abs(center[1]) < 0.001) centerCapCount++;
    const quad = [0, 1, 2, 5].map((v) => `${positions[base + v * 3]},${positions[base + v * 3 + 1]},${positions[base + v * 3 + 2]}`).sort().join("|");
    if (seen.has(quad)) correctWinding = false;
    seen.add(quad);
  }
  check(`${name}: exterior side quads`, sides === expectedSides, `got ${sides}`);
  check(`${name}: only z = +/- depth/2 and outward triangle winding`, onlyCapDepths && correctWinding);
  check(`${name}: no duplicate coplanar quads and flat per-face colors`, seen.size === faceCount && matchingVertexColors);
  return { positions, colors, faceCount, centerCapCount };
}
const opaque = voxelCase("single opaque pixel", 1, 1, [1], [[255, 0, 0]], 6, 4);
check("isolated pixel has front and back caps", opaque.faceCount === 6);
voxelCase("fully opaque 2x2", 2, 2, [1, 1, 1, 1], Array.from({ length: 4 }, () => [140, 150, 160]), 16, 8);
const transparent = voxelCase("transparent background", 3, 1, [0, 1, 0], [[0, 0, 0], [20, 80, 200], [0, 0, 0]], 6, 4);
check("transparent neighbors do not emit geometry", transparent.faceCount === 6);
const adjacent = voxelCase("adjacent different-color pixels", 2, 1, [1, 1], [[255, 0, 0], [0, 255, 0]], 10, 6);
const expectedGreen = 1;
check("back cap retains its corresponding source pixel color", Math.abs(adjacent.colors[7 * 18 + 1] - expectedGreen) < 1e-6);
const ringOccupancy = [1, 1, 1, 1, 0, 1, 1, 1, 1];
const ring = voxelCase("transparent interior hole", 3, 3, ringOccupancy, Array.from({ length: 9 }, () => [80, 100, 120]), 32, 16);
check("transparent center remains uncapped", ring.centerCapCount === 0);

console.log("anime.js v4 contracts");
// Regression: `animejs/lib/anime.es.js` (v3 path) does not exist in animejs v4
// and the v3 default-export API was removed.
check("ScrollAnimations imports from the animejs root", /from "animejs"/.test(scrollAnimations) && !/animejs\/lib/.test(scrollAnimations));
check("ScrollAnimations never hides content without JS (fallback reveal)", scrollAnimations.includes("try") && scrollAnimations.includes("catch"));

console.log("display contracts");
// Regression: without image-rendering:pixelated the CSS-scaled canvas blurs
// the quantized result — the original "it just blurs the picture" bug.
check("globals.css defines .pixelated-canvas", globals.includes("pixelated-canvas"));
check("globals.css sets image-rendering: pixelated", /image-rendering:\s*pixelated/.test(globals));
check("EditorCanvas applies pixelated-canvas to previews", (editorCanvas.match(/pixelated-canvas/g) ?? []).length >= 2);

console.log("safety contracts");
check("Hero shows its showcase image instantly (the calm first impression)", hero.includes("examples/crystal-sword.webp"));
check("Hero 3D demo lazy-loads ThreePixelPreview (never in the main bundle)", hero.includes('import("@/components/editor/ThreePixelPreview")') && !/import ThreePixelPreview|from\s+"@\/components\/editor\/ThreePixelPreview"/.test(hero));
check("EditorCanvas wraps the 3D preview in SceneErrorBoundary", editorCanvas.includes("SceneErrorBoundary"));
check("ThreePixelPreview lazy-loaded (dynamic import, never in the main bundle)", editorCanvas.includes("dynamic(") && editorCanvas.includes("ThreePixelPreview"));
check("hero showcase image exists", existsSync(new URL("../public/examples/crystal-sword.webp", import.meta.url)));
check("ThreePixelPreview pauses while off-screen", threePreview.includes("IntersectionObserver") && threePreview.includes("document.hidden"));
check("ThreePixelPreview disposal keeps its canvas WebGL context reusable", threePreview.includes("renderer.dispose()") && !threePreview.includes("renderer.forceContextLoss()"));
check("ThreePixelPreview can save a 3D snapshot", threePreview.includes("toBlob"));
check("ThreePixelPreview can export a 3D model (GLB)", threePreview.includes("GLTFExporter"));


if (failures > 0) {
  console.error(`\n${failures} 3D guard check(s) failed`);
  process.exit(1);
}
console.log("\nAll 3D guard checks passed.");
