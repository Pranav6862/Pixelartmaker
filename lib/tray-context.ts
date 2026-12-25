"use client";

import { createContext, useContext } from "react";
import type { TrayItem } from "@/lib/tray-store";

export type TrayContextValue = {
  /** False until the first read finishes, so the UI can avoid a flash of "empty". */
  ready: boolean;
  /** False when the browser cannot hold a Tray (private mode, storage blocked). */
  available: boolean;
  items: TrayItem[];
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Returns false when nothing was saved; the reason is announced to screen readers. */
  save: (input: { blob: Blob; name: string; source: string }) => Promise<boolean>;
  remove: (id: string) => Promise<void>;
  clear: () => Promise<void>;
  /** Opens the panel so the user can pick an image for a specific tool. */
  requestPick: (handler: (file: File) => void) => void;
  /** Clears any pending pick handler; called when a tool unmounts. */
  cancelPick: () => void;
  picking: boolean;
  announce: (message: string) => void;
};

export const TrayContext = createContext<TrayContextValue | null>(null);

export function useTray(): TrayContextValue | null {
  return useContext(TrayContext);
}

/** "PNG · 240 KB · 2 min ago" — deliberately plain, no jargon. */
export function trayItemMeta(item: TrayItem, now: number): string {
  const format = item.type === "image/jpeg" ? "JPG" : item.type.replace("image/", "").toUpperCase();
  return `${format} · ${formatSize(item.size)} · ${formatAge(item.createdAt, now)}`;
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

function formatAge(createdAt: number, now: number): string {
  const minutes = Math.floor((now - createdAt) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}
