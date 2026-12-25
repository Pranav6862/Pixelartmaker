"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Cross-tool handoff.
 *
 * A tool announces nothing; it only listens. The Tray panel fetches the picked
 * image, builds a real File and fires one window event. Whichever listening
 * tool is actually visible on screen claims it, so on pages where several
 * tools are mounted at once (the image workspace renders all seven panels and
 * hides the inactive ones) the visible panel wins and the hidden ones ignore it.
 */
export const TRAY_HANDOFF_EVENT = "pixelartmaker:tray-file";

export type TrayHandoffDetail = { file: File; handled: boolean };

export function dispatchTrayFile(file: File): boolean {
  const detail: TrayHandoffDetail = { file, handled: false };
  window.dispatchEvent(new CustomEvent<TrayHandoffDetail>(TRAY_HANDOFF_EVENT, { detail }));
  return detail.handled;
}

/**
 * Attach the returned ref to the tool's outermost element, and the tool will
 * accept images sent from the Tray. The ref is what tells a visible panel apart
 * from one that is mounted but hidden behind an inactive tab.
 */
export function useTrayHandoff<T extends HTMLElement>(onFile: (file: File) => void): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  const callback = useRef(onFile);
  callback.current = onFile;

  useEffect(() => {
    const listener = (event: Event) => {
      const element = ref.current;
      // A hidden panel has no layout boxes, so it never steals the image.
      if (!element || element.getClientRects().length === 0) return;
      const detail = (event as CustomEvent<TrayHandoffDetail>).detail;
      if (!detail || detail.handled) return;
      detail.handled = true;
      callback.current(detail.file);
    };
    window.addEventListener(TRAY_HANDOFF_EVENT, listener);
    return () => window.removeEventListener(TRAY_HANDOFF_EVENT, listener);
  }, []);

  return ref;
}
