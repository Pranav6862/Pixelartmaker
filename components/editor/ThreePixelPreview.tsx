"use client";

import { useEffect, useRef, useState } from "react";
import { AmbientLight, Box3, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, GridHelper, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { animate } from "animejs";
import { ChevronDown, Sparkles } from "lucide-react";
import { PixelRender } from "@/lib/pixel-art";
import type { DepthMap } from "@/lib/depth";
import { countUsage } from "@/lib/usage-counter";

interface ThreePreviewStats {
  triangles: number;
  vertices: number;
}

interface ThreePixelPreviewProps {
  rendered: PixelRender;
  pixelSize: number;
  /** false = bare scene for display (hero demo): no panel chrome, no action buttons. */
  chrome?: boolean;
  /** Optional artwork texture mapped onto the front face of the extrusion. */
  texture?: HTMLImageElement | HTMLCanvasElement;
  /**
   * Optional AI-estimated depth map (0..1, higher = closer). When present,
   * each part of the artwork bulges by its estimated depth, so a blade is
   * thinner than its guard. When absent, the silhouette + luminance relief
   * is used unchanged.
   */
  depth?: DepthMap | null;
  /** Studio only: a quiet floor grid and a soft contact shadow under the model. */
  showFloor?: boolean;
  /** Fires once the scene is built, with its size stats. */
  onReady?: (stats: ThreePreviewStats) => void;
}

/** Cap instanced cubes so huge grids stay smooth; larger grids are strided evenly. */
const MAX_INSTANCES = 20_000;

/**
 * Separate 1-D dilation then erosion (a morphological closing) on the solid
 * mask. Artwork often carries hairline transparent seams inside its outline —
 * anti-aliased edges, thin strokes, letter gaps. Left alone the mesh opens up
 * along them, the side walls show through, and the model reads as hollow with
 * streaky inner faces. Bridging gaps thinner than the radius keeps the body
 * closed while genuine large cut-outs (a ring, a frame) stay open.
 */
function morphClose(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  if (radius <= 0) return mask;
  const dilate = new Uint8Array(mask.length);
  const erode = new Uint8Array(mask.length);
  // Horizontal pass, then vertical, for both operations.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let on = 0;
      for (let d = -radius; d <= radius && !on; d++) {
        const nx = x + d;
        if (nx >= 0 && nx < width && mask[y * width + nx]) on = 1;
      }
      dilate[y * width + x] = on;
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let on = 0;
      for (let d = -radius; d <= radius && !on; d++) {
        const ny = y + d;
        if (ny >= 0 && ny < height && dilate[ny * width + x]) on = 1;
      }
      erode[y * width + x] = on;
    }
  }
  const closed = new Uint8Array(mask.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let off = 0;
      for (let d = -radius; d <= radius && !off; d++) {
        const nx = x + d;
        if (nx >= 0 && nx < width && !erode[y * width + nx]) off = 1;
      }
      closed[y * width + x] = off ? 0 : 1;
    }
  }
  const result = new Uint8Array(mask.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let off = 0;
      for (let d = -radius; d <= radius && !off; d++) {
        const ny = y + d;
        if (ny >= 0 && ny < height && !closed[ny * width + x]) off = 1;
      }
      result[y * width + x] = off ? 0 : 1;
    }
  }
  return result;
}

/**
 * Bilinear read of an AI depth map at a normalized (u, v) position.
 * The map is stretched to the full artwork box when it is produced, so
 * normalized coordinates line up with the art without extra transforms.
 */
function sampleDepth(map: DepthMap, u: number, v: number): number {
  const x = Math.min(map.width - 1, Math.max(0, u * (map.width - 1)));
  const y = Math.min(map.height - 1, Math.max(0, v * (map.height - 1)));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(map.width - 1, x0 + 1);
  const y1 = Math.min(map.height - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const top = map.data[y0 * map.width + x0] * (1 - fx) + map.data[y0 * map.width + x1] * fx;
  const bottom = map.data[y1 * map.width + x0] * (1 - fx) + map.data[y1 * map.width + x1] * fx;
  return top * (1 - fy) + bottom * fy;
}

function formatCount(value: number): string {
  return value >= 10_000 ? `${(value / 1000).toFixed(1)}k` : value.toLocaleString();
}

export default function ThreePixelPreview({ rendered, pixelSize, chrome = true, texture, depth = null, showFloor = false, onReady }: ThreePixelPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestCaptureRef = useRef<(() => void) | null>(null);
  const requestModelRef = useRef<((format: "glb" | "obj" | "stl") => void) | null>(null);
  const apiRef = useRef<{ setWireframe: (on: boolean) => void; setClay: (on: boolean) => void; setSpin: (on: boolean) => void; resetCamera: () => void } | null>(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const [wireframe, setWireframe] = useState(false);
  const [clayView, setClayView] = useState(false);
  const [spin, setSpin] = useState(true);
  const [stats, setStats] = useState<ThreePreviewStats | null>(null);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [showNudge, setShowNudge] = useState(true);
  const [mountAttempts, setMountAttempts] = useState(0);
  // Where the visitor was looking, so a depth map that arrives a moment after
  // the toggle does not snap their view back to the front.
  const viewStateRef = useRef<{ position: [number, number, number]; target: [number, number, number] } | null>(null);
  const prevInputsRef = useRef<{ rendered: unknown; pixelSize: number; texture: unknown; showFloor: boolean; depth: unknown } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!rendered || !container || !canvas) {
      // Refs can be unset for a tick right after mount; retry briefly instead of
      // leaving the loading state stuck forever.
      if (rendered && mountAttempts < 5) {
        const retry = window.requestAnimationFrame(() => setMountAttempts((count) => count + 1));
        return () => window.cancelAnimationFrame(retry);
      }
      return;
    }

    // A rebuild caused only by the depth map keeps the current angle; any other
    // change (new art, pixel size, form) frames the model afresh as before.
    const previous = prevInputsRef.current;
    const keepView =
      previous !== null &&
      previous.rendered === rendered &&
      previous.pixelSize === pixelSize &&
      previous.texture === texture &&
      previous.showFloor === showFloor &&
      previous.depth !== depth;
    prevInputsRef.current = { rendered, pixelSize, texture, showFloor, depth };

    // Read the pixel grid (small canvas: one cell per output block).
    const context = rendered.pixelGrid.getContext("2d", { willReadFrequently: true });
    if (!context) {
      onReadyRef.current?.({ triangles: 0, vertices: 0 });
      return;
    }
    const gridWidth = rendered.pixelGrid.width;
    const gridHeight = rendered.pixelGrid.height;
    const gridData = context.getImageData(0, 0, gridWidth, gridHeight).data;

    const totalCells = gridWidth * gridHeight;
    const stride = Math.max(1, Math.ceil(Math.sqrt(totalCells / MAX_INSTANCES)));
    let triangleCount = 0;
    let vertexCount = 0;

    // Scene setup.
    const scene = new Scene();
    const fov = 45;
    const camera = new PerspectiveCamera(fov, 1, 0.1, 10000);
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      onReadyRef.current?.({ triangles: 0, vertices: 0 });
      return; // WebGL unavailable; the 2D preview still works.
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    scene.add(new AmbientLight(0xffffff, 1.1));
    const keyLight = new DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(5, 10, 7.5);
    scene.add(keyLight);
    const fillLight = new DirectionalLight(0x88bbff, 0.5);
    fillLight.position.set(-6, -4, 6);
    scene.add(fillLight);

    // How deep each cell sits inside the silhouette (0 at the edge) — the
    // shared basis for the smooth solid and the voxel body's bevel.
    const mask = new Uint8Array(totalCells);
    for (let i = 0; i < totalCells; i++) mask[i] = gridData[i * 4 + 3] === 0 ? 0 : 1;
    // Distance from the silhouette edge (0 at the edge): the shared basis for
    // the smooth solid's bulge and the voxel body's bevel.
    function chamferDistance(w: number, h: number, m: Uint8Array): Float32Array {
      const d = new Float32Array(w * h);
      for (let i = 0; i < w * h; i++) d[i] = m[i] ? 1e9 : 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (!m[i]) continue;
          let v = d[i];
          if (x > 0) v = Math.min(v, d[i - 1] + 1);
          if (y > 0) {
            v = Math.min(v, d[i - w] + 1);
            if (x > 0) v = Math.min(v, d[i - w - 1] + 1.414);
            if (x < w - 1) v = Math.min(v, d[i - w + 1] + 1.414);
          }
          d[i] = v;
        }
      }
      for (let y = h - 1; y >= 0; y--) {
        for (let x = w - 1; x >= 0; x--) {
          const i = y * w + x;
          if (!m[i]) continue;
          let v = d[i];
          if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
          if (y < h - 1) {
            v = Math.min(v, d[i + w] + 1);
            if (x < w - 1) v = Math.min(v, d[i + w + 1] + 1.414);
            if (x > 0) v = Math.min(v, d[i + w - 1] + 1.414);
          }
          d[i] = v;
        }
      }
      return d;
    }
    const dist = chamferDistance(gridWidth, gridHeight, mask);
    const BEVEL_CELLS = 7;

    const cubeEdge = pixelSize * stride * 0.85;
    const disposables: { dispose(): void }[] = [];
    let subject: Mesh | InstancedMesh;

    if (texture) {
      // Showcase mode: a closed solid built from the artwork itself.
      // The artwork's alpha defines the silhouette at high resolution; its own
      // pixels are mapped onto a gently inflated front surface with a flat
      // back and side walls stitched along the edge — smooth, crisp, and
      // solid from every angle.
      const texW = (texture as HTMLImageElement).naturalWidth || texture.width || 1;
      const texH = (texture as HTMLImageElement).naturalHeight || texture.height || 1;
      const sampleLong = 288;
      const sampleW = Math.max(2, Math.round((texW / Math.max(texW, texH)) * sampleLong));
      const sampleH = Math.max(2, Math.round((texH / Math.max(texW, texH)) * sampleLong));
      const sampleTotal = sampleW * sampleH;
      const cellW = (gridWidth * pixelSize) / sampleW;
      const cellH = (gridHeight * pixelSize) / sampleH;

      const source = document.createElement("canvas");
      source.width = texW;
      source.height = texH;
      const sourceContext = source.getContext("2d");
      if (!sourceContext) return;
      sourceContext.drawImage(texture, 0, 0, texW, texH);
      const sourceImage = sourceContext.getImageData(0, 0, texW, texH);
      const sourcePixels = sourceImage.data;

      const solid = new Uint8Array(sampleTotal);
      for (let y = 0; y < sampleH; y++) {
        for (let x = 0; x < sampleW; x++) {
          const px = Math.min(texW - 1, Math.floor(((x + 0.5) / sampleW) * texW));
          const py = Math.min(texH - 1, Math.floor(((y + 0.5) / sampleH) * texH));
          solid[y * sampleW + x] = sourcePixels[(py * texW + px) * 4 + 3] >= 128 ? 1 : 0;
        }
      }
      // Bridge hairline seams before measuring the bevel, so thin transparent
      // gaps stop opening the surface into a hollow shell.
      const seamRadius = Math.max(1, Math.round(sampleW * 0.02));
      const body = morphClose(solid, sampleW, sampleH, seamRadius);
      const sampleDist = chamferDistance(sampleW, sampleH, body);
      const cellAverage = Math.max(0.001, (cellW + cellH) / 2);

      // Artwork luminance at sample resolution, lightly blurred: brighter
      // areas bulge a little more, so the relief follows the picture itself
      // (a blade thinner than its guard) instead of one uniform inflation.
      const luma = new Float32Array(sampleTotal);
      for (let y = 0; y < sampleH; y++) {
        for (let x = 0; x < sampleW; x++) {
          const i = y * sampleW + x;
          const px = Math.min(texW - 1, Math.floor(((x + 0.5) / sampleW) * texW));
          const py = Math.min(texH - 1, Math.floor(((y + 0.5) / sampleH) * texH));
          const p = (py * texW + px) * 4;
          luma[i] = solid[i] ? (0.299 * sourcePixels[p] + 0.587 * sourcePixels[p + 1] + 0.114 * sourcePixels[p + 2]) / 255 : 0;
        }
      }
      // Dithering and fine detail are high-frequency luminance. Feeding that
      // straight into thickness corrugates the surface into thin ridges, which
      // is what makes detailed artwork look chewed. Blur it well away first.
      for (let pass = 0; pass < 6; pass++) {
        const blurred = new Float32Array(sampleTotal);
        for (let y = 0; y < sampleH; y++) {
          for (let x = 0; x < sampleW; x++) {
            let sum = 0;
            let n = 0;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const nx = x + dx;
                const ny = y + dy;
                if (nx < 0 || ny < 0 || nx >= sampleW || ny >= sampleH) continue;
                sum += luma[ny * sampleW + nx];
                n++;
              }
            }
            blurred[y * sampleW + x] = sum / n;
          }
        }
        luma.set(blurred);
      }

      // A flat face with a rounded edge — the shape of an extruded pixel-art
      // object. Inflating the whole width into a dome reads as a pillow: seen
      // at a grazing angle its crests and troughs look like crumpled foil, so
      // the body stays flat and only the last few cells curve into the rim.
      const frontZ = new Float32Array(sampleTotal);
      const backZ = new Float32Array(sampleTotal);
      // Full thickness for the widest part of the artwork, measured in the
      // same pixels the artwork is drawn in.
      const slabThickness = Math.min(gridWidth, gridHeight) * pixelSize * 0.07;
      // World distance the rim curves over: about three drawn pixels, so the
      // edge is a soft shoulder rather than a razor cut.
      const edgeCells = Math.max(2, Math.round((pixelSize * 3) / cellAverage));
      for (let i = 0; i < sampleTotal; i++) {
        const detail = 0.9 + 0.2 * luma[i];
        // With AI depth the thickness follows the estimated shape: a blade
        // reads thinner than its guard. The range is wide enough to see,
        // because a subtle one made the option look like it did nothing.
        let shape = 1;
        if (depth) {
          const sx = i % sampleW;
          const sy = (i - sx) / sampleW;
          const d = sampleDepth(depth, (sx + 0.5) / sampleW, (sy + 0.5) / sampleH);
          shape = 0.55 + 0.9 * d;
        }
        // Thickness follows the part's OWN half-width, so a slim blade stays
        // slim and a chunky guard stays chunky.
        const halfWidth = sampleDist[i] * cellAverage;
        const thickness = Math.min(slabThickness, halfWidth * 0.8) * detail * shape;
        // Rounded shoulder: 0 at the silhouette, full thickness one short
        // ramp inwards, flat across the rest of the body.
        const ramp = Math.min(1, sampleDist[i] / edgeCells);
        const shoulder = Math.sqrt(1 - (1 - ramp) * (1 - ramp));
        const bulge = thickness * shoulder;
        frontZ[i] = bulge * 0.5;
        backZ[i] = -bulge * 0.5;
      }

      const positions = new Float32Array(sampleTotal * 2 * 3);
      const uvs = new Float32Array(sampleTotal * 2 * 2);
      const indices: number[] = [];
      for (let y = 0; y < sampleH; y++) {
        for (let x = 0; x < sampleW; x++) {
          const i = y * sampleW + x;
          const wx = (x - sampleW / 2) * cellW;
          const wy = -(y - sampleH / 2) * cellH;
          const u = sampleW > 1 ? x / (sampleW - 1) : 0;
          const v = sampleH > 1 ? 1 - y / (sampleH - 1) : 0;
          positions[i * 3] = wx;
          positions[i * 3 + 1] = wy;
          positions[i * 3 + 2] = frontZ[i];
          uvs[i * 2] = u;
          uvs[i * 2 + 1] = v;
          const j = (sampleTotal + i) * 3;
          positions[j] = wx;
          positions[j + 1] = wy;
          positions[j + 2] = backZ[i];
          // Same UVs as the front: the back shows the artwork (mirrored, as
          // any real object's back does). Mirroring the UV instead would
          // sample the wrong texels whenever the artwork is off-centre in
          // its image, rendering the back black.
          uvs[(sampleTotal + i) * 2] = u;
          uvs[(sampleTotal + i) * 2 + 1] = v;
        }
      }
      for (let y = 0; y < sampleH - 1; y++) {
        for (let x = 0; x < sampleW - 1; x++) {
          const a = y * sampleW + x;
          const b = a + 1;
          const c = a + sampleW;
          const d = c + 1;
          if (!(body[a] || body[b] || body[c] || body[d])) continue;
          indices.push(a, c, b, b, c, d);
          const A = sampleTotal + a;
          const B = sampleTotal + b;
          const C = sampleTotal + c;
          const D = sampleTotal + d;
          indices.push(A, B, C, B, D, C);
        }
      }
      // Side walls stitch the front surface to the back along the silhouette so
      // the solid is closed from every angle — no see-through at the rim. Each
      // wall segment gets its own four vertices sharing one UV sampled at the
      // silhouette edge, so the rim shows the edge colour cleanly instead of
      // streaked, stretched texels.
      const wallPositions: number[] = [];
      const wallUvs: number[] = [];
      const wallIndices: number[] = [];
      const wall = (a: number, b: number, solidVertex: number) => {
        const base = sampleTotal * 2 + wallPositions.length / 3;
        const corners = [a, b, sampleTotal + b, sampleTotal + a];
        for (const corner of corners) {
          wallPositions.push(positions[corner * 3], positions[corner * 3 + 1], positions[corner * 3 + 2]);
          wallUvs.push(uvs[solidVertex * 2], uvs[solidVertex * 2 + 1]);
        }
        wallIndices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      };
      for (let y = 0; y < sampleH; y++) {
        for (let x = 0; x < sampleW; x++) {
          const a = y * sampleW + x;
          // Walls follow the closed body: a seam that is now part of the solid
          // must not leave a wall standing inside it.
          if (x + 1 < sampleW && body[a] !== body[a + 1]) wall(a, a + 1, body[a] ? a : a + 1);
          if (y + 1 < sampleH && body[a] !== body[a + sampleW]) wall(a, a + sampleW, body[a] ? a : a + sampleW);
          if (x === 0 && y + 1 < sampleH && body[a] && body[a + sampleW]) wall(a, a + sampleW, a);
          if (x === sampleW - 1 && y + 1 < sampleH && body[a] && body[a + sampleW]) wall(a, a + sampleW, a);
          if (y === 0 && x + 1 < sampleW && body[a] && body[a + 1]) wall(a, a + 1, a);
          if (y === sampleH - 1 && x + 1 < sampleW && body[a] && body[a + 1]) wall(a, a + 1, a);
        }
      }
      const gridVertexCount = sampleTotal * 2;
      const wallVertexCount = wallPositions.length / 3;
      const totalVertexCount = gridVertexCount + wallVertexCount;
      const allPositions = new Float32Array(totalVertexCount * 3);
      allPositions.set(positions);
      allPositions.set(wallPositions, gridVertexCount * 3);
      const allUvs = new Float32Array(totalVertexCount * 2);
      allUvs.set(uvs);
      allUvs.set(wallUvs, gridVertexCount * 2);
      for (const index of wallIndices) indices.push(index);
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(allPositions, 3));
      geometry.setAttribute("uv", new BufferAttribute(allUvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      // Bake soft shading into vertex colors so slopes and both faces read as
      // gently lit while the texture itself stays the exact artwork. The
      // rounded back is lit like the front; the rim walls sit in light shadow
      // for a clean, solid edge.
      const allColors = new Float32Array(totalVertexCount * 3);
      const normals = geometry.getAttribute("normal");
      for (let i = 0; i < totalVertexCount; i++) {
        const lambert = Math.max(0, normals.getX(i) * 0.32 + normals.getY(i) * 0.5 + normals.getZ(i) * 0.8);
        let shade: number;
        if (i < sampleTotal) shade = 0.78 + 0.22 * lambert;
        else if (i < gridVertexCount) shade = 0.6 + 0.22 * lambert;
        else shade = 0.55 + 0.2 * lambert;
        allColors[i * 3] = shade;
        allColors[i * 3 + 1] = shade;
        allColors[i * 3 + 2] = shade;
      }
      geometry.setAttribute("color", new BufferAttribute(allColors, 3));
      // Fill the transparent rim with its nearest opaque colors so the last
      // sliver of geometry never samples empty texels.
      for (let pass = 0; pass < 3; pass++) {
        const fill: { x: number; y: number; r: number; g: number; b: number }[] = [];
        for (let y = 0; y < texH; y++) {
          for (let x = 0; x < texW; x++) {
            const p = (y * texW + x) * 4;
            if (sourcePixels[p + 3] > 0) continue;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= texW || ny >= texH) continue;
              const q = (ny * texW + nx) * 4;
              if (sourcePixels[q + 3] > 0) {
                fill.push({ x, y, r: sourcePixels[q], g: sourcePixels[q + 1], b: sourcePixels[q + 2] });
                break;
              }
            }
          }
        }
        for (const f of fill) {
          const p = (f.y * texW + f.x) * 4;
          sourcePixels[p] = f.r;
          sourcePixels[p + 1] = f.g;
          sourcePixels[p + 2] = f.b;
          sourcePixels[p + 3] = 255;
        }
        if (fill.length === 0) break;
      }
      // Seams bridged above are still transparent in the texture, which the
      // opaque material would show as black lines down the model. Flood the
      // inside of the closed body with its nearest opaque colours.
      {
        const seen = new Uint8Array(texW * texH);
        const queue: number[] = [];
        const insideBody = (x: number, y: number) => {
          const sx = Math.min(sampleW - 1, Math.floor(((x + 0.5) / texW) * sampleW));
          const sy = Math.min(sampleH - 1, Math.floor(((y + 0.5) / texH) * sampleH));
          return body[sy * sampleW + sx] === 1;
        };
        const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
        for (let y = 0; y < texH; y++) {
          for (let x = 0; x < texW; x++) {
            const p = y * texW + x;
            if (sourcePixels[p * 4 + 3] > 0 || !insideBody(x, y)) continue;
            for (const [dx, dy] of neighbours) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx < 0 || ny < 0 || nx >= texW || ny >= texH) continue;
              const q = (ny * texW + nx) * 4;
              if (sourcePixels[q + 3] === 0) continue;
              sourcePixels[p * 4] = sourcePixels[q];
              sourcePixels[p * 4 + 1] = sourcePixels[q + 1];
              sourcePixels[p * 4 + 2] = sourcePixels[q + 2];
              sourcePixels[p * 4 + 3] = 255;
              seen[p] = 1;
              queue.push(p);
              break;
            }
          }
        }
        for (let head = 0; head < queue.length; head++) {
          const p = queue[head];
          const x = p % texW;
          const y = (p - x) / texW;
          for (const [dx, dy] of neighbours) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= texW || ny >= texH) continue;
            const np = ny * texW + nx;
            if (seen[np] || sourcePixels[np * 4 + 3] > 0 || !insideBody(nx, ny)) continue;
            sourcePixels[np * 4] = sourcePixels[p * 4];
            sourcePixels[np * 4 + 1] = sourcePixels[p * 4 + 1];
            sourcePixels[np * 4 + 2] = sourcePixels[p * 4 + 2];
            sourcePixels[np * 4 + 3] = 255;
            seen[np] = 1;
            queue.push(np);
          }
        }
      }
      sourceContext.putImageData(sourceImage, 0, 0);
      const solidTexture = new CanvasTexture(source);
      solidTexture.colorSpace = SRGBColorSpace;
      const solidMaterial = new MeshBasicMaterial({ map: solidTexture, vertexColors: true, side: DoubleSide });
      subject = new Mesh(geometry, solidMaterial);
      disposables.push(geometry, solidMaterial, solidTexture);
      triangleCount = indices.length / 3;
      vertexCount = totalVertexCount;
    } else {
      // Voxel mode (studio): one cube per sampled pixel via InstancedMesh.
      // Note: per-instance colors (setColorAt) work without `vertexColors:
      // true` — enabling it without a geometry color attribute renders every
      // cube black.
      const boxGeometry = new BoxGeometry(cubeEdge, cubeEdge, cubeEdge);
      const voxelMaterial = new MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 });
      const capacity = Math.ceil(gridWidth / stride) * Math.ceil(gridHeight / stride);
      const instancedMesh = new InstancedMesh(boxGeometry, voxelMaterial, capacity);
      const maxDepth = Math.min(gridWidth, gridHeight) * pixelSize * 0.14;
      const color = new Color();
      const matrix = new Matrix4();
      const position = new Vector3();
      const orientation = new Quaternion();
      const scale = new Vector3();
      let count = 0;
      for (let y = 0; y < gridHeight; y += stride) {
        for (let x = 0; x < gridWidth; x += stride) {
          const offset = (y * gridWidth + x) * 4;
          if (gridData[offset + 3] === 0) continue; // skip transparent cells
          color.setRGB(gridData[offset] / 255, gridData[offset + 1] / 255, gridData[offset + 2] / 255);
          const bevel = Math.min(dist[y * gridWidth + x], BEVEL_CELLS) / BEVEL_CELLS;
          const luma = (0.299 * gridData[offset] + 0.587 * gridData[offset + 1] + 0.114 * gridData[offset + 2]) / 255;
          // Quantize depth to whole cubes so the relief reads as stacked
          // blocks, and center each cube on z = 0 so it bulges out BOTH the
          // front and the back — previously every front face sat on one flat
          // plane and the back was a plain wall.
          const rawDepth = maxDepth * (0.45 + 0.55 * Math.sqrt(bevel)) * (0.92 + 0.16 * luma);
          const depth = Math.max(1, Math.round(rawDepth / cubeEdge)) * cubeEdge;
          position.set(
            (x - gridWidth / 2) * pixelSize,
            -(y - gridHeight / 2) * pixelSize,
            0
          );
          scale.set(1, 1, depth / cubeEdge);
          matrix.compose(position, orientation, scale);
          instancedMesh.setMatrixAt(count, matrix);
          instancedMesh.setColorAt(count, color);
          count++;
        }
      }
      instancedMesh.count = count;
      instancedMesh.instanceMatrix.needsUpdate = true;
      if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
      triangleCount = count * 12;
      vertexCount = count * 24;
      subject = instancedMesh;
      disposables.push(boxGeometry, voxelMaterial);
    }
    scene.add(subject);

    // Fit the camera so the whole artwork is in frame at any rotation: measure
    // the real bounds (construction can overshoot the nominal grid), center the
    // subject, and keep breathing room so nothing clips the edges.
    const worldWidth = gridWidth * pixelSize + cubeEdge;
    const worldHeight = gridHeight * pixelSize + cubeEdge;
    const bounds = new Box3().setFromObject(subject);
    const boundsSize = new Vector3();
    const boundsCenter = new Vector3();
    bounds.getSize(boundsSize);
    bounds.getCenter(boundsCenter);
    subject.position.sub(boundsCenter);
    // A Y rotation projects to at most this width; the height never changes.
    const rotatedWidth = Math.hypot(boundsSize.x, boundsSize.z);
    const fitMargin = 1.22;
    const fitDistanceFor = (aspect: number) => {
      const halfTan = Math.tan(((fov / 2) * Math.PI) / 180);
      return Math.max(
        ((boundsSize.y / 2) * fitMargin) / halfTan,
        ((rotatedWidth / 2) * fitMargin) / (halfTan * Math.max(0.5, aspect)),
      );
    };
    camera.position.set(0, 0, fitDistanceFor(1));
    camera.lookAt(0, 0, 0);

    // Drag to rotate; gentle idle spin unless the user prefers reduced motion.
    const controls = new OrbitControls(camera, canvas);
    controls.enableZoom = false;
    controls.enablePan = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    controls.autoRotate = !reducedMotion;
    controls.autoRotateSpeed = 0.8;
    controls.saveState();

    if (keepView && viewStateRef.current) {
      const saved = viewStateRef.current;
      camera.position.set(saved.position[0], saved.position[1], saved.position[2]);
      camera.position.setLength(fitDistanceFor(camera.aspect));
      controls.target.set(saved.target[0], saved.target[1], saved.target[2]);
      controls.update();
    }

    // Studio floor: a quiet grid and a soft contact shadow ground the model.
    if (showFloor) {
      const floorSize = Math.max(worldWidth, worldHeight) * 1.5;
      const grid = new GridHelper(floorSize, 22, 0x39423f, 0x2c3431);
      const gridMaterial = grid.material as unknown as { transparent: boolean; opacity: number };
      gridMaterial.transparent = true;
      gridMaterial.opacity = 0.5;
      grid.position.y = -worldHeight / 2 - worldHeight * 0.08;
      scene.add(grid);
      const shadowCanvas = document.createElement("canvas");
      shadowCanvas.width = 128;
      shadowCanvas.height = 128;
      const shadowContext = shadowCanvas.getContext("2d");
      if (shadowContext) {
        const gradient = shadowContext.createRadialGradient(64, 64, 8, 64, 64, 64);
        gradient.addColorStop(0, "rgba(0,0,0,0.42)");
        gradient.addColorStop(1, "rgba(0,0,0,0)");
        shadowContext.fillStyle = gradient;
        shadowContext.fillRect(0, 0, 128, 128);
      }
      const shadowTexture = new CanvasTexture(shadowCanvas);
      const shadowGeometry = new PlaneGeometry(worldWidth * 1.25, worldWidth * 1.25);
      const shadowMaterial = new MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false });
      const shadow = new Mesh(shadowGeometry, shadowMaterial);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = grid.position.y + worldHeight * 0.012;
      scene.add(shadow);
      disposables.push(grid, shadowGeometry, shadowMaterial, shadowTexture);
    }

    // View controls drive the live scene without rebuilding it.
    const subjectMaterials = (Array.isArray(subject.material) ? subject.material : [subject.material]) as (MeshBasicMaterial | MeshStandardMaterial)[];
    const savedMaps = subjectMaterials.map((material) => material.map ?? null);
    const savedInstanceColors = subject instanceof InstancedMesh ? subject.instanceColor?.array.slice(0) : undefined;
    apiRef.current = {
      setWireframe(on) {
        for (const material of subjectMaterials) material.wireframe = on;
      },
      setClay(on) {
        for (let i = 0; i < subjectMaterials.length; i++) {
          const material = subjectMaterials[i];
          material.map = on ? null : savedMaps[i];
          material.color.set(on ? 0xd8d1c4 : 0xffffff);
          material.needsUpdate = true;
        }
        if (subject instanceof InstancedMesh && subject.instanceColor && savedInstanceColors) {
          const colors = subject.instanceColor.array as Float32Array;
          if (on) {
            for (let i = 0; i < colors.length; i += 3) {
              colors[i] = 0.85;
              colors[i + 1] = 0.82;
              colors[i + 2] = 0.76;
            }
          } else {
            colors.set(savedInstanceColors);
          }
          subject.instanceColor.needsUpdate = true;
        }
      },
      setSpin(on) {
        controls.autoRotate = on && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      },
      resetCamera() {
        controls.reset();
      },
    };

    const statsResult = { triangles: triangleCount, vertices: vertexCount };
    setStats(statsResult);
    onReadyRef.current?.(statsResult);

    // Smooth intro: the scene eases in from a slight angle (skipped for reduced motion).
    const intro = { t: reducedMotion ? 1 : 0 };
    const introTween = reducedMotion ? null : animate(intro, { t: 1, duration: 850, ease: "outCubic" });

    // No work while off-screen or the tab is hidden.
    let sceneVisible = true;
    const visibility = new IntersectionObserver(([entry]) => {
      sceneVisible = entry.isIntersecting;
    }, { threshold: 0 });
    visibility.observe(container);

    // "Save 3D PNG": captures the canvas right after a render in the same frame.
    const capture = { wanted: false };
    requestCaptureRef.current = () => { capture.wanted = true; };

    // 3D downloads: exported from the live scene, each exporter loaded on demand.
    requestModelRef.current = (format) => {
      void (async () => {
        try {
          let blob: Blob;
          if (format === "glb") {
            const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js");
            const data = await new Promise<ArrayBuffer>((resolve, reject) => {
              new GLTFExporter().parse(subject, (value) => resolve(value as ArrayBuffer), () => reject(new Error("export failed")), { binary: true });
            });
            blob = new Blob([data], { type: "model/gltf-binary" });
          } else if (format === "obj") {
            const { OBJExporter } = await import("three/examples/jsm/exporters/OBJExporter.js");
            blob = new Blob([new OBJExporter().parse(subject)], { type: "text/plain" });
          } else {
            const { STLExporter } = await import("three/examples/jsm/exporters/STLExporter.js");
            const data = new STLExporter().parse(subject, { binary: true });
            blob = new Blob([data], { type: "model/stl" });
          }
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = `pixelforge-model.${format}`;
          document.body.appendChild(anchor);
          anchor.click();
          countUsage("pixel_art_3d");
          anchor.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        } catch {
          // Export is a convenience; the preview keeps working without it.
        }
      })();
    };

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      // Keep the model fully framed at the new shape without touching the
      // angle the visitor is viewing from.
      camera.position.setLength(fitDistanceFor(camera.aspect));
      renderer.setSize(width, height, false);
    };
    window.addEventListener("resize", handleResize);
    // Refit when the container itself changes size (overlays, sidebars, mobile
    // panels) so the scene can never render at a stale size.
    const sizeObserver = new ResizeObserver(() => handleResize());
    sizeObserver.observe(container);
    handleResize();

    let frameId = 0;
    const tick = () => {
      frameId = window.requestAnimationFrame(tick);
      if (!sceneVisible || document.hidden) return;
      if (intro.t < 1) subject.rotation.y = -0.55 * (1 - intro.t);
      controls.update();
      renderer.render(scene, camera);
      if (capture.wanted) {
        capture.wanted = false;
        canvas.toBlob((blob) => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = "pixelforge-3d.png";
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        }, "image/png");
      }
    };
    tick();

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      sizeObserver.disconnect();
      visibility.disconnect();
      requestCaptureRef.current = null;
      requestModelRef.current = null;
      apiRef.current = null;
      // Remember the angle so a depth-only rebuild can restore it.
      viewStateRef.current = {
        position: [camera.position.x, camera.position.y, camera.position.z],
        target: [controls.target.x, controls.target.y, controls.target.z],
      };
      controls.dispose();
      introTween?.pause();
      scene.remove(subject);
      // The instanced block mesh owns GPU instance buffers beyond its geometry
      // and material; dispose it so replacing artwork never leaks them.
      if (subject instanceof InstancedMesh) subject.dispose();
      for (const item of disposables) item.dispose();
      // The effect also restarts when the form or render changes, reusing this
      // canvas. Force-losing its WebGL context here makes the next renderer
      // initialization on the same canvas fail (notably smooth-solid ↔ pixels).
      // dispose() releases scene/GPU resources while keeping the canvas reusable.
      renderer.dispose();
    };
  }, [rendered, pixelSize, texture, depth, showFloor, mountAttempts]);

  useEffect(() => { apiRef.current?.setWireframe(wireframe); }, [wireframe]);
  // The discovery nudge offers the wireframe view once; it stands down as soon
  // as the view is tried or its moment passes.
  useEffect(() => {
    if (wireframe) setShowNudge(false);
  }, [wireframe]);
  useEffect(() => {
    if (!showNudge) return;
    const timer = window.setTimeout(() => setShowNudge(false), 12_000);
    return () => window.clearTimeout(timer);
  }, [showNudge]);
  useEffect(() => { apiRef.current?.setClay(clayView); }, [clayView]);
  useEffect(() => { apiRef.current?.setSpin(spin); }, [spin]);

  return (
    <div
      ref={containerRef}
      className={chrome ? "relative flex h-full min-h-[380px] w-full flex-col overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-charcoal-800 to-charcoal-900 shadow-soft sm:min-h-64" : "relative h-full w-full overflow-hidden"}
    >
      <div className="relative min-h-0 flex-1">
        <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full cursor-grab active:cursor-grabbing" aria-label="3D pixel art preview" />
        {chrome ? (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-lg bg-charcoal-900/80 px-2.5 py-1 text-[11px] font-medium text-accent-cyan backdrop-blur sm:bottom-4 sm:left-4 sm:px-3 sm:text-xs">
            Drag to rotate
          </span>
        ) : null}
        {chrome && showNudge && !wireframe && stats ? (
            <div className="absolute inset-x-0 bottom-16 z-10 hidden justify-center px-4 sm:bottom-20 sm:flex">
              <button
                type="button"
                onClick={() => { setWireframe(true); setShowNudge(false); }}
                className="glass-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-accent-ivory hover:text-accent-cyan"
              >
                <Sparkles size={13} className="text-accent-cyan" /> Try the wireframe view
              </button>
            </div>
          ) : null}
      </div>
      {chrome ? (
        <div className="order-2 flex flex-wrap items-center justify-center gap-2 border-t border-white/10 bg-charcoal-900/80 p-2 sm:absolute sm:inset-x-0 sm:top-4 sm:z-10 sm:border-0 sm:bg-transparent sm:p-0">
            <div className="flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-charcoal-900/80 p-1 shadow-soft backdrop-blur">
              <button type="button" onClick={() => setWireframe((value) => !value)} aria-pressed={wireframe} className={`glass-btn rounded-lg px-2.5 py-1 text-xs font-medium ${wireframe ? "text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"}`}>Wireframe</button>
              <button type="button" onClick={() => setClayView((value) => !value)} aria-pressed={clayView} className={`glass-btn rounded-lg px-2.5 py-1 text-xs font-medium ${clayView ? "text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"}`}>Clay</button>
              <button type="button" onClick={() => setSpin((value) => !value)} aria-pressed={spin} className={`glass-btn rounded-lg px-2.5 py-1 text-xs font-medium ${spin ? "text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"}`}>Spin</button>
              <button type="button" onClick={() => apiRef.current?.resetCamera()} className="glass-btn rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-accent-ivory">Reset</button>
            </div>
            {stats ? <span className="glass-chip px-2.5 py-1 text-[10px] tabular-nums sm:text-[11px]">{formatCount(stats.triangles)} tris · {formatCount(stats.vertices)} verts</span> : null}
            <div className="relative">
              <button type="button" onClick={() => setDownloadOpen((value) => !value)} aria-expanded={downloadOpen} className="glass-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium text-accent-ivory hover:text-accent-cyan">
                Download 3D <ChevronDown size={13} className={downloadOpen ? "rotate-180 transition" : "transition"} />
              </button>
              {downloadOpen ? (
                <>
                  <button type="button" aria-label="Close download menu" tabIndex={-1} onClick={() => setDownloadOpen(false)} className="fixed inset-0 z-0 cursor-default" />
                  <div className="absolute top-full right-0 z-10 mt-2 w-48 overflow-hidden rounded-xl border border-white/10 bg-charcoal-900/95 shadow-soft backdrop-blur">
                    <button type="button" onClick={() => { requestCaptureRef.current?.(); setDownloadOpen(false); }} className="block w-full px-3.5 py-2.5 text-left text-xs font-medium text-accent-ivory transition hover:bg-white/5">Save 3D PNG</button>
                    <button type="button" onClick={() => { requestModelRef.current?.("glb"); setDownloadOpen(false); }} className="block w-full px-3.5 py-2.5 text-left text-xs font-medium text-accent-ivory transition hover:bg-white/5">Download .glb</button>
                    <button type="button" onClick={() => { requestModelRef.current?.("obj"); setDownloadOpen(false); }} className="block w-full px-3.5 py-2.5 text-left text-xs font-medium text-accent-ivory transition hover:bg-white/5">Download .obj</button>
                    <button type="button" onClick={() => { requestModelRef.current?.("stl"); setDownloadOpen(false); }} className="block w-full px-3.5 py-2.5 text-left text-xs font-medium text-accent-ivory transition hover:bg-white/5">Download .stl</button>
                  </div>
                </>
              ) : null}
            </div>
        </div>
      ) : null}
    </div>
  );
}
