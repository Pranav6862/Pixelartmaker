"use client";

import { useEffect, useRef } from "react";

/**
 * Slow aurora flow behind the landing page: wide light ribbons drifting through
 * layered sine fields plus two glow orbs. Drawn at half resolution so the
 * upscale keeps every edge soft. Redraws at ~30fps, stops with the tab, and
 * paints a single still frame when the user prefers reduced motion.
 */
export default function AuroraBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let lastPaint = -1000;

    const resize = () => {
      canvas.width = Math.max(1, Math.round(window.innerWidth * 0.5));
      canvas.height = Math.max(1, Math.round(window.innerHeight * 0.5));
    };

    // Fixed phases make the flow identical on every visit — no flicker between mounts.
    const ribbons = [
      { base: 0.26, amplitude: 0.14, width: 0.17, speed: 0.000055, hue: "46, 230, 214", alpha: 0.16, phase: 0 },
      { base: 0.54, amplitude: 0.19, width: 0.21, speed: 0.000042, hue: "52, 211, 153", alpha: 0.12, phase: 2.1 },
      { base: 0.78, amplitude: 0.13, width: 0.18, speed: 0.000048, hue: "242, 179, 61", alpha: 0.1, phase: 4.2 },
    ];
    const orbs = [
      { x: 0.2, y: 0.3, radius: 0.55, hue: "46, 230, 214", alpha: 0.07, speed: 0.00006 },
      { x: 0.8, y: 0.62, radius: 0.62, hue: "242, 179, 61", alpha: 0.055, speed: 0.000045 },
    ];

    const draw = (time: number) => {
      const width = canvas.width;
      const height = canvas.height;
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = "lighter";

      for (const ribbon of ribbons) {
        const travel = time * ribbon.speed + ribbon.phase;
        // Three passes (wide-dim to narrow-bright) fake a soft glow without a blur filter.
        for (let pass = 0; pass < 3; pass += 1) {
          const widthFactor = [1, 0.62, 0.3][pass];
          const alpha = ribbon.alpha * [0.45, 0.38, 0.3][pass];
          const gradient = context.createLinearGradient(0, 0, width, 0);
          gradient.addColorStop(0, `rgba(${ribbon.hue}, 0)`);
          gradient.addColorStop(0.3, `rgba(${ribbon.hue}, ${alpha})`);
          gradient.addColorStop(0.7, `rgba(${ribbon.hue}, ${alpha})`);
          gradient.addColorStop(1, `rgba(${ribbon.hue}, 0)`);
          context.strokeStyle = gradient;
          context.lineWidth = height * ribbon.width * widthFactor;
          context.lineCap = "round";
          context.beginPath();
          for (let step = 0; step <= 52; step += 1) {
            const x = -0.05 + (step / 52) * 1.1;
            const taper = Math.sin(Math.min(1, Math.max(0, x)) * Math.PI);
            const y =
              ribbon.base +
              Math.sin(x * 4.2 + travel * 2 * Math.PI) * ribbon.amplitude * taper +
              Math.sin(x * 9.7 - travel * 3.1) * ribbon.amplitude * 0.25 * taper;
            const px = x * width;
            const py = y * height;
            if (step === 0) context.moveTo(px, py);
            else context.lineTo(px, py);
          }
          context.stroke();
        }
      }

      for (const orb of orbs) {
        const drift = time * orb.speed;
        const x = (orb.x + Math.sin(drift) * 0.05) * width;
        const y = (orb.y + Math.cos(drift * 1.3) * 0.06) * height;
        const radius = orb.radius * height;
        const glow = context.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, `rgba(${orb.hue}, ${orb.alpha})`);
        glow.addColorStop(1, `rgba(${orb.hue}, 0)`);
        context.fillStyle = glow;
        context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }

      context.globalCompositeOperation = "source-over";
    };

    const tick = (time: number) => {
      frame = window.requestAnimationFrame(tick);
      if (time - lastPaint < 33) return;
      lastPaint = time;
      draw(time);
    };

    const onResize = () => {
      resize();
      draw(lastPaint > 0 ? lastPaint : 0);
    };
    window.addEventListener("resize", onResize);
    resize();

    if (reducedMotion) draw(0);
    else frame = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
