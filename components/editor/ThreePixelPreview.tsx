"use client";

import { useEffect, useRef } from "react";
import { AmbientLight, BoxGeometry, CanvasTexture, Color, DirectionalLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { animate } from "animejs";
import { PixelRender } from "@/lib/pixel-art";

interface ThreePixelPreviewProps {
  rendered: PixelRender;
  pixelSize: number;
  /** false = bare scene for display (hero demo): no panel chrome, no action buttons. */
  chrome?: boolean;
  /** Optional artwork texture mapped onto the front face of the extrusion. */
  texture?: HTMLImageElement | HTMLCanvasElement;
}

/** Cap instanced cubes so huge grids stay smooth; larger grids are strided evenly. */
const MAX_INSTANCES = 20_000;

export default function ThreePixelPreview({ rendered, pixelSize, chrome = true, texture }: ThreePixelPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestCaptureRef = useRef<(() => void) | null>(null);
  const requestGlbRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!rendered || !container || !canvas) return;

    // Read the pixel grid (small canvas: one cell per output block).
    const context = rendered.pixelGrid.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    const gridWidth = rendered.pixelGrid.width;
    const gridHeight = rendered.pixelGrid.height;
    const gridData = context.getImageData(0, 0, gridWidth, gridHeight).data;

    const totalCells = gridWidth * gridHeight;
    const stride = Math.max(1, Math.ceil(Math.sqrt(totalCells / MAX_INSTANCES)));

    // Scene setup.
    const scene = new Scene();
    const fov = 45;
    const camera = new PerspectiveCamera(fov, 1, 0.1, 10000);
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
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

    // One cube per sampled pixel via InstancedMesh. Note: per-instance colors
    // (setColorAt) work without `vertexColors: true` — enabling it without a
    // geometry color attribute renders every cube black.
    const cubeEdge = pixelSize * stride * 0.85;
    const boxGeometry = new BoxGeometry(cubeEdge, cubeEdge, cubeEdge);
    const material = new MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 });
    const capacity = Math.ceil(gridWidth / stride) * Math.ceil(gridHeight / stride);
    const instancedMesh = new InstancedMesh(boxGeometry, material, capacity);

    // Real thickness: cells deep inside the silhouette extrude further, so
    // the artwork becomes a beveled solid instead of a flat plate. A two-pass
    // chamfer distance transform measures how far each cell sits from the
    // edge, and the artwork's own shading adds gentle relief on top.
    const mask = new Uint8Array(totalCells);
    for (let i = 0; i < totalCells; i++) mask[i] = gridData[i * 4 + 3] === 0 ? 0 : 1;
    const dist = new Float32Array(totalCells);
    for (let i = 0; i < totalCells; i++) dist[i] = mask[i] ? 1e9 : 0;
    for (let y = 0; y < gridHeight; y++) {
      for (let x = 0; x < gridWidth; x++) {
        const i = y * gridWidth + x;
        if (!mask[i]) continue;
        let d = dist[i];
        if (x > 0) d = Math.min(d, dist[i - 1] + 1);
        if (y > 0) {
          d = Math.min(d, dist[i - gridWidth] + 1);
          if (x > 0) d = Math.min(d, dist[i - gridWidth - 1] + 1.414);
          if (x < gridWidth - 1) d = Math.min(d, dist[i - gridWidth + 1] + 1.414);
        }
        dist[i] = d;
      }
    }
    for (let y = gridHeight - 1; y >= 0; y--) {
      for (let x = gridWidth - 1; x >= 0; x--) {
        const i = y * gridWidth + x;
        if (!mask[i]) continue;
        let d = dist[i];
        if (x < gridWidth - 1) d = Math.min(d, dist[i + 1] + 1);
        if (y < gridHeight - 1) {
          d = Math.min(d, dist[i + gridWidth] + 1);
          if (x < gridWidth - 1) d = Math.min(d, dist[i + gridWidth + 1] + 1.414);
          if (x > 0) d = Math.min(d, dist[i + gridWidth - 1] + 1.414);
        }
        dist[i] = d;
      }
    }
    const BEVEL_CELLS = 7;
    // Real depth: the solid is about a fifth as deep as the artwork is wide
    // (like a chunky 3D game item) — cells sit flush at the front face and
    // bevel toward the back, never a floating plate. The optional artwork
    // texture sits flush on that face.
    const maxDepth = Math.min(gridWidth, gridHeight) * pixelSize * 0.22;
    const faceZ = maxDepth / 2;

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
        const depth = maxDepth * (0.45 + 0.55 * Math.sqrt(bevel)) * (0.92 + 0.16 * luma);
        position.set(
          (x - gridWidth / 2) * pixelSize,
          -(y - gridHeight / 2) * pixelSize,
          faceZ - depth / 2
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
    scene.add(instancedMesh);

    // Optional textured face: the original artwork mapped flush onto the
    // front of the extrusion, so the subject keeps its detail up close.
    let faceMesh: Mesh | null = null;
    let faceTexture: CanvasTexture<HTMLImageElement | HTMLCanvasElement> | null = null;
    let faceMaterial: MeshBasicMaterial | null = null;
    let faceGeometry: PlaneGeometry | null = null;
    if (texture) {
      faceTexture = new CanvasTexture(texture);
      faceTexture.colorSpace = SRGBColorSpace;
      faceMaterial = new MeshBasicMaterial({ map: faceTexture, alphaTest: 0.5 });
      faceGeometry = new PlaneGeometry(gridWidth * pixelSize, gridHeight * pixelSize);
      faceMesh = new Mesh(faceGeometry, faceMaterial);
      faceMesh.position.z = faceZ + cubeEdge * 0.02;
      scene.add(faceMesh);
    }

    // Fit the camera so the whole artwork is in frame.
    const worldWidth = gridWidth * pixelSize + cubeEdge;
    const worldHeight = gridHeight * pixelSize + cubeEdge;
    const fitHeightDistance = (worldHeight / 2) / Math.tan(((fov / 2) * Math.PI) / 180);
    const fitWidthDistance = (worldWidth / 2) / Math.tan(((fov / 2) * Math.PI) / 180) / camera.aspect;
    camera.position.set(0, 0, Math.max(fitHeightDistance, fitWidthDistance) * 1.25);
    camera.lookAt(0, 0, 0);

    // Drag to rotate; gentle idle spin unless the user prefers reduced motion.
    const controls = new OrbitControls(camera, canvas);
    controls.enableZoom = false;
    controls.enablePan = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    controls.autoRotate = !reducedMotion;
    controls.autoRotateSpeed = 0.8;

    // Smooth intro: the scene eases in from a slight angle (skipped for reduced motion).
    const intro = { t: reducedMotion ? 1 : 0 };
    if (!reducedMotion) animate(intro, { t: 1, duration: 850, ease: "outCubic" });

    // No work while off-screen or the tab is hidden.
    let sceneVisible = true;
    const visibility = new IntersectionObserver(([entry]) => {
      sceneVisible = entry.isIntersecting;
    }, { threshold: 0 });
    visibility.observe(container);

    // "Save 3D PNG": captures the canvas right after a render in the same frame.
    const capture = { wanted: false };
    requestCaptureRef.current = () => { capture.wanted = true; };

    // "Download 3D (.glb)": exports the voxel model as a standard 3D file
    // (opens in Blender, online viewers, game engines). Loaded on demand.
    requestGlbRef.current = () => {
      void (async () => {
        try {
          const { GLTFExporter } = await import("three/examples/jsm/exporters/GLTFExporter.js");
          const exporter = new GLTFExporter();
          exporter.parse(
            instancedMesh,
            (result) => {
              const blob = new Blob([result as ArrayBuffer], { type: "model/gltf-binary" });
              const url = URL.createObjectURL(blob);
              const anchor = document.createElement("a");
              anchor.href = url;
              anchor.download = "pixelforge-model.glb";
              document.body.appendChild(anchor);
              anchor.click();
              anchor.remove();
              window.setTimeout(() => URL.revokeObjectURL(url), 1500);
            },
            () => undefined,
            { binary: true },
          );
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
      renderer.setSize(width, height, false);
    };
    window.addEventListener("resize", handleResize);
    handleResize();

    let frameId = 0;
    const tick = () => {
      frameId = window.requestAnimationFrame(tick);
      if (!sceneVisible || document.hidden) return;
      if (intro.t < 1) instancedMesh.rotation.y = -0.55 * (1 - intro.t);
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
      visibility.disconnect();
      requestCaptureRef.current = null;
      requestGlbRef.current = null;
      controls.dispose();
      boxGeometry.dispose();
      material.dispose();
      instancedMesh.dispose();
      if (faceMesh) scene.remove(faceMesh);
      if (faceGeometry) faceGeometry.dispose();
      if (faceMaterial) faceMaterial.dispose();
      if (faceTexture) faceTexture.dispose();
      renderer.dispose();
    };
  }, [rendered, pixelSize]);

  return (
    <div
      ref={containerRef}
      className={chrome ? "relative h-full min-h-64 w-full overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-charcoal-800 to-charcoal-900 shadow-soft" : "relative h-full w-full overflow-hidden"}
    >
      <canvas ref={canvasRef} className="block h-full w-full cursor-grab active:cursor-grabbing" aria-label="3D pixel art preview" />
      {chrome ? (
      <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-2">
        <span className="pointer-events-none rounded-lg bg-charcoal-900/80 px-3 py-1 text-xs font-medium text-accent-cyan backdrop-blur">
          Drag to rotate the 3D view
        </span>
        <button
          type="button"
          onClick={() => requestCaptureRef.current?.()}
          className="glass-btn rounded-lg px-3 py-1 text-xs font-medium text-accent-ivory hover:text-accent-cyan"
        >
          Save 3D PNG
        </button>
        <button
          type="button"
          onClick={() => requestGlbRef.current?.()}
          className="glass-btn rounded-lg px-3 py-1 text-xs font-medium text-accent-ivory hover:text-accent-cyan"
        >
          Download 3D (.glb)
        </button>
      </div>
      ) : null}
    </div>
  );
}
