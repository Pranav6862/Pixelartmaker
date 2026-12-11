"use client";

import { useLayoutEffect, useRef } from "react";
import { animate } from "animejs";

interface ScrollAnimationsProps {
  children: React.ReactNode;
}

/**
 * Reveals any descendant marked with `scroll-reveal` (fade + short rise) when it
 * first scrolls into view. Set `data-reveal-delay` (milliseconds) on an element
 * to stagger a group. Content is fully visible without JavaScript or when
 * the user prefers reduced motion; elements are only hidden once the observer
 * is armed, so nothing gets stuck at opacity 0.
 */
export default function ScrollAnimations({ children }: ScrollAnimationsProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const elements = Array.from(container.querySelectorAll<HTMLElement>(".scroll-reveal, .scroll-clip"));
    if (elements.length === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const reveal = (element: HTMLElement) => {
      const delay = Number(element.dataset.revealDelay ?? 0) || 0;
      if (element.classList.contains("scroll-clip")) element.style.clipPath = "inset(0 0 0% 0)";
      try {
        animate(element, {
          opacity: [0, 1],
          translateY: [16, 0],
          duration: 650,
          delay,
          ease: "outExpo",
        });
      } catch {
        // Never let an animation failure hide content.
        element.style.opacity = "1";
        element.style.transform = "none";
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          reveal(entry.target as HTMLElement);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
    );
    // Hide just before paint only now that we know we will animate on scroll.
    // Elements already on screen when this runs (an anchor landing or a
    // re-mount) show instantly: hiding them would blank content the visitor
    // is already looking at.
    for (const element of elements) {
      const rect = element.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) continue;
      element.style.opacity = "0";
      element.style.transform = "translateY(16px)";
      if (element.classList.contains("scroll-clip")) element.style.clipPath = "inset(0 0 100% 0)";
      observer.observe(element);
    }

    return () => {
      observer.disconnect();
      for (const element of elements) {
        element.style.opacity = "";
        element.style.transform = "";
        element.style.clipPath = "";
      }
    };
  }, []);

  return <div ref={containerRef}>{children}</div>;
}
