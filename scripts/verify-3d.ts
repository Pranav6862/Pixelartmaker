/**
 * Regression guard for the three.js / anime.js surfaces. Run:
 *   npm run verify:3d
 * (or `node --experimental-strip-types scripts/verify-3d.ts`)
 *
 * Each check encodes a bug that actually happened or a contract the 3D relies
 * on. If one fails, fix the code — do NOT delete the check.
 */
import { existsSync, readFileSync } from "node:fs";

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
  check(`${name}: smooth-solid rear follows a convex contour instead of a flat card`, source.includes("maxBulge * 0.18 * Math.sqrt(bevel)"));
  check(`${name}: rear uses a clean shaded finish, not a stretched source texture`, source.includes("rearFaceColor") && !source.includes("rearTexture"));
  check(`${name}: 3D art stays front-facing until the user opts into spin`, source.includes("const [spin, setSpin] = useState(false)") && source.includes("controls.autoRotate = false"));
  check(`${name}: side material remains separate from front and rear textures`, source.includes("sideMaterial") && source.includes("geometry.addGroup"));
  check(`${name}: rear and side shading follows surface normals`, source.includes("0.58 + 0.38 * lambert"));
  check(`${name}: uses InstancedMesh`, source.includes("InstancedMesh"));
  check(`${name}: cancels requestAnimationFrame on unmount`, source.includes("cancelAnimationFrame"));
  check(`${name}: disposes GPU resources`, /\.dispose\(\)/.test(source));
  check(`${name}: respects prefers-reduced-motion`, source.includes("prefers-reduced-motion"));
  check(`${name}: has a failure fallback (try/catch or webglFailed)`, source.includes("webglFailed") || source.includes("catch"));
}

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
