"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { animate } from "animejs";
import { TREE_MAP, TREE_PALETTES, cellHex } from "@/lib/pixel-tree";
import PixelTreeSvg from "./PixelTreeSvg";

/**
 * The hero centerpiece: a voxel pixel-art tree rendered with three.js that
 * re-colors itself (anime.js tweens) when a palette chip is pressed. Cubes
 * pop in from the ground up on first paint.
 *
 * Resilience contract (see AGENTS.md — do not break the 3D):
 *  - any three.js failure falls back to <PixelTreeSvg />, chips keep working
 *  - the render loop is cancelled and all GPU resources are disposed on unmount
 *  - prefers-reduced-motion disables the idle sway and entrance animation
 */

function cellColors(specIndex: number): Record<number, THREE.Color> {
  const spec = TREE_PALETTES[specIndex];
  return {
    1: new THREE.Color(cellHex(spec, 1)),
    2: new THREE.Color(cellHex(spec, 2)),
    3: new THREE.Color(cellHex(spec, 3)),
    4: new THREE.Color(cellHex(spec, 4)),
    5: new THREE.Color(cellHex(spec, 5)),
    6: new THREE.Color(cellHex(spec, 6)),
    7: new THREE.Color(cellHex(spec, 7)),
  };
}

export default function PixelTreeHero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activePalette, setActivePalette] = useState(3); // GHIBLI, matching the design reference
  const [webglFailed, setWebglFailed] = useState(false);

  // Latest palette index lives in refs so the three.js loop never restarts.
  const paletteIndexRef = useRef(activePalette);
  const recolorRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    paletteIndexRef.current = activePalette;
    recolorRef.current?.();
  }, [activePalette]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || webglFailed) return;

    let cancelled = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.BoxGeometry | null = null;
    let material: THREE.MeshStandardMaterial | null = null;
    let mesh: THREE.InstancedMesh | null = null;
    let floor: THREE.Mesh | null = null;
    let floorGeometry: THREE.PlaneGeometry | null = null;
    let floorMaterial: THREE.MeshBasicMaterial | null = null;
    let floorTexture: THREE.CanvasTexture | null = null;
    let frameId = 0;

    try {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
      camera.position.set(0, 1.2, 21);
      camera.lookAt(0, -0.4, 0);

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

      scene.add(new THREE.AmbientLight(0xffffff, 1.15));
      const key = new THREE.DirectionalLight(0xffffff, 1.5);
      key.position.set(6, 9, 8);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x7cf0ff, 0.55);
      rim.position.set(-7, 3, -5);
      scene.add(rim);

      // Soft grounding glow beneath the tree — a calm, premium base.
      const floorCanvas = document.createElement("canvas");
      floorCanvas.width = 128;
      floorCanvas.height = 128;
      const floorCtx = floorCanvas.getContext("2d");
      if (floorCtx) {
        const glow = floorCtx.createRadialGradient(64, 64, 6, 64, 64, 64);
        glow.addColorStop(0, "rgba(124, 232, 160, 0.30)");
        glow.addColorStop(1, "rgba(124, 232, 160, 0)");
        floorCtx.fillStyle = glow;
        floorCtx.fillRect(0, 0, 128, 128);
        floorTexture = new THREE.CanvasTexture(floorCanvas);
        floorGeometry = new THREE.PlaneGeometry(30, 14);
        floorMaterial = new THREE.MeshBasicMaterial({ map: floorTexture, transparent: true, depthWrite: false });
        floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -(TREE_MAP.length / 2) + 0.4;
        scene.add(floor);
      }

      // Collect cells, sorted bottom-up so the entrance grows from the ground.
      const cells: { x: number; y: number; kind: number }[] = [];
      const rows = TREE_MAP.length;
      const cols = TREE_MAP[0].length;
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const kind = Number(TREE_MAP[y][x]);
          if (kind > 0) cells.push({ x, y, kind });
        }
      }
      cells.sort((a, b) => b.y - a.y || a.x - b.x);

      geometry = new THREE.BoxGeometry(0.96, 0.96, 1.35);
      material = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.06 });
      mesh = new THREE.InstancedMesh(geometry, material, cells.length);
      const matrix = new THREE.Matrix4();
      const position = new THREE.Vector3();
      const quaternion = new THREE.Quaternion();
      const scale = new THREE.Vector3(1, 1, 1);

      const offsets: { px: number; py: number; colorIndex: number }[] = [];
      cells.forEach((cell, index) => {
        const px = cell.x - cols / 2 + 0.5;
        const py = (rows - 1 - cell.y) - rows / 2 + 1.2;
        offsets.push({ px, py, colorIndex: cell.kind });
        position.set(px, py, 0);
        matrix.compose(position, quaternion, scale);
        mesh!.setMatrixAt(index, matrix);
      });
      scene.add(mesh);

      // Color state: two ramps lerped every frame while a transition runs.
      let currentColors = cellColors(paletteIndexRef.current);
      let fromColors = currentColors;
      let toColors = currentColors;
      const mix = { v: 1 };
      const entrance = { v: reducedMotion ? 1 : 0 };

      const writeColors = () => {
        const blended: Record<number, THREE.Color> = {};
        for (const key of [1, 2, 3, 4, 5, 6, 7] as const) {
          blended[key] = fromColors[key].clone().lerp(toColors[key], mix.v);
        }
        const scratch = new THREE.Color();
        offsets.forEach((offset, index) => {
          mesh!.setColorAt(index, scratch.copy(blended[offset.colorIndex]));
        });
        if (mesh!.instanceColor) mesh!.instanceColor.needsUpdate = true;
      };
      writeColors();

      recolorRef.current = () => {
        // Snapshot what is on screen right now, then tween to the pressed palette.
        const blendedNow: Record<number, THREE.Color> = {};
        for (const key of [1, 2, 3, 4, 5, 6, 7] as const) {
          blendedNow[key] = fromColors[key].clone().lerp(toColors[key], mix.v);
        }
        fromColors = blendedNow;
        toColors = cellColors(paletteIndexRef.current);
        mix.v = 0;
        animate(mix, { v: 1, duration: 650, ease: "outCubic" });
      };

      if (!reducedMotion) {
        animate(entrance, { v: 1, duration: 1100, ease: "outExpo" });
      }

      const handleResize = () => {
        if (!container || !renderer) return;
        const rect = container.getBoundingClientRect();
        const width = Math.max(1, rect.width);
        const height = Math.max(1, rect.height);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
      };
      window.addEventListener("resize", handleResize);
      handleResize();

      const startTime = performance.now();

      // Performance: rewrite instance matrices/colors only while a transition
      // runs, and pause the whole scene while it is scrolled off-screen.
      let lastEntrance = -1;
      let lastMix = -1;
      let sceneVisible = true;
      const visibility = new IntersectionObserver(([entry]) => {
        sceneVisible = entry.isIntersecting;
      }, { threshold: 0 });
      visibility.observe(container);

      const tick = () => {
        frameId = window.requestAnimationFrame(tick);
        if (cancelled || !mesh || !sceneVisible || document.hidden) return;

        if (entrance.v !== lastEntrance) {
          // Entrance: cubes pop in bottom-up, one small overshoot each.
          const reveal = entrance.v * (cells.length + 6);
          offsets.forEach((offset, index) => {
            const local = Math.max(0, Math.min(1, reveal - index));
            const pop = local < 1 ? local * local * (3 - 2 * local) : 1; // smoothstep
            position.set(offset.px, offset.py, 0);
            scale.setScalar(Math.max(0.001, pop));
            matrix.compose(position, quaternion, scale);
            mesh!.setMatrixAt(index, matrix);
          });
          mesh.instanceMatrix.needsUpdate = true;
          lastEntrance = entrance.v;
        }

        if (mix.v !== lastMix) {
          writeColors();
          lastMix = mix.v;
        }

        if (!reducedMotion) {
          const t = (performance.now() - startTime) / 1000;
          mesh.rotation.y = Math.sin(t * 0.35) * 0.16;
          mesh.rotation.x = Math.sin(t * 0.22) * 0.05;
        }

        renderer!.render(scene, camera);
      };
      tick();

      return () => {
        cancelled = true;
        window.cancelAnimationFrame(frameId);
        window.removeEventListener("resize", handleResize);
        visibility.disconnect();
        recolorRef.current = null;
        geometry?.dispose();
        material?.dispose();
        mesh?.dispose();
        floorGeometry?.dispose();
        floorMaterial?.dispose();
        floorTexture?.dispose();
        floor = null;
        renderer?.dispose();
      };
    } catch {
      // Any three.js failure (no WebGL, context loss, driver issues) must never
      // break the page: stop the loop and fall back to the SVG tree.
      cancelled = true;
      window.cancelAnimationFrame(frameId);
      geometry?.dispose();
      material?.dispose();
      mesh?.dispose();
      floorGeometry?.dispose();
      floorMaterial?.dispose();
      floorTexture?.dispose();
      floor = null;
      renderer?.dispose();
      recolorRef.current = null;
      setWebglFailed(true);
    }
  }, [webglFailed]);

  return (
    <div
      ref={containerRef}
      className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-b from-[#10161a] to-[#0b0f0e] shadow-soft sm:aspect-[5/5]"
    >
      {webglFailed ? (
        <div className="flex h-full w-full items-center justify-center p-8">
          <PixelTreeSvg paletteIndex={activePalette} />
        </div>
      ) : (
        <canvas ref={canvasRef} className="block h-full w-full" aria-label="Voxel pixel-art tree preview that recolors with each palette" />
      )}
      <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-1.5 p-4">
        {TREE_PALETTES.map((spec, index) => {
          const selected = activePalette === index;
          return (
            <button
              key={spec.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setActivePalette(index)}
              className={`rounded-md border px-2.5 py-1.5 font-pixel text-[10px] tracking-wide transition ${
                selected
                  ? "border-accent-cyan/60 bg-accent-cyan/15 text-accent-cyan"
                  : "border-white/10 bg-charcoal-900/70 text-muted-foreground hover:border-white/25 hover:text-accent-ivory"
              }`}
            >
              {spec.id}
            </button>
          );
        })}
      </div>
    </div>
  );
}
