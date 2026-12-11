"use client";

import { useEffect, useRef } from "react";

/**
 * A soft light that trails the cursor across the hero, gently revealing the
 * pixel grid and glows underneath. It lags behind the pointer with a slow
 * settle, so it feels like a warm glow rather than a spotlight. Purely
 * decorative: it never starts for reduced motion or touch, and it stops
 * entirely when the tab hides or the card unmounts.
 */
export default function HeroCursorLight() {
  const lightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const light = lightRef.current;
    const host = light?.parentElement;
    if (!light || !host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover)").matches) return;

    const half = 260;
    let frame = 0;
    let active = false;
    let settled = true;
    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;

    const tick = () => {
      x += (targetX - x) * 0.085;
      y += (targetY - y) * 0.085;
      light.style.transform = `translate3d(${x - half}px, ${y - half}px, 0)`;
      settled = Math.abs(targetX - x) + Math.abs(targetY - y) < 0.5;
      if (settled && !active) {
        frame = 0;
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };
    const start = () => {
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      targetX = event.clientX - rect.left;
      targetY = event.clientY - rect.top;
      if (settled && !active) {
        x = targetX;
        y = targetY;
      }
      active = true;
      light.classList.add("hero-cursor-light-on");
      start();
    };
    const onLeave = () => {
      active = false;
      light.classList.remove("hero-cursor-light-on");
      start();
    };
    const onVisibility = () => {
      if (document.hidden) {
        if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
        }
      } else {
        start();
      }
    };

    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div ref={lightRef} className="hero-cursor-light" />
    </div>
  );
}
