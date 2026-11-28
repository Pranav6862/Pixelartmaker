/**
 * Regression guard for the three.js / anime.js surfaces. Run:
 *   npm run verify:3d
 * (or `node --experimental-strip-types scripts/verify-3d.ts`)
 *
 * Each check encodes a bug that actually happened or a contract the 3D relies
 * on. If one fails, fix the code — do NOT delete the check.
 */
import { readFileSync } from "node:fs";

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

const treeHero = code("components/marketing/PixelTreeHero.tsx");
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
for (const [name, source] of [["PixelTreeHero", treeHero], ["ThreePixelPreview", threePreview]] as const) {
  // Regression: vertexColors:true on geometry without a color attribute renders
  // every InstancedMesh cube black (three r1xx shader chunks multiply by the
  // missing attribute). Per-instance setColorAt works without it.
  check(`${name}: no vertexColors on materials (black-cube regression)`, !/vertexColors/.test(source));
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
check("PixelTreeHero animates with anime.js v4 `animate()`", /import \{ animate \} from "animejs"/.test(treeHero));

console.log("display contracts");
// Regression: without image-rendering:pixelated the CSS-scaled canvas blurs
// the quantized result — the original "it just blurs the picture" bug.
check("globals.css defines .pixelated-canvas", globals.includes("pixelated-canvas"));
check("globals.css sets image-rendering: pixelated", /image-rendering:\s*pixelated/.test(globals));
check("EditorCanvas applies pixelated-canvas to previews", (editorCanvas.match(/pixelated-canvas/g) ?? []).length >= 2);

console.log("safety contracts");
check("Hero wraps the 3D tree in SceneErrorBoundary", hero.includes("SceneErrorBoundary"));
check("EditorCanvas wraps the 3D preview in SceneErrorBoundary", editorCanvas.includes("SceneErrorBoundary"));
check("3D components lazy-loaded (dynamic import, never in the main bundle)", editorCanvas.includes("dynamic(") && editorCanvas.includes("ThreePixelPreview") && hero.includes('import("./PixelTreeHero")'));
check("PixelTreeSvg fallback exists", read("components/marketing/PixelTreeSvg.tsx").includes("TREE_MAP"));
check("PixelTreeHero pauses while off-screen", treeHero.includes("IntersectionObserver") && treeHero.includes("document.hidden"));
check("ThreePixelPreview pauses while off-screen", threePreview.includes("IntersectionObserver") && threePreview.includes("document.hidden"));
check("ThreePixelPreview can save a 3D snapshot", threePreview.includes("toBlob"));

if (failures > 0) {
  console.error(`\n${failures} 3D guard check(s) failed`);
  process.exit(1);
}
console.log("\nAll 3D guard checks passed.");
