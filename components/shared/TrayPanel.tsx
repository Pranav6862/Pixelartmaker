"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  Crop,
  Eraser,
  FileDown,
  Inbox,
  Scaling,
  Stamp,
  X,
} from "lucide-react";
import { formatSize, trayItemMeta, useTray } from "@/lib/tray-context";
import { dispatchTrayFile } from "@/lib/use-tray-handoff";
import type { TrayItem } from "@/lib/tray-store";

const toolTargets = [
  { href: "/image-compressor", label: "Compress", icon: FileDown },
  { href: "/image-resizer", label: "Resize", icon: Scaling },
  { href: "/image-converter", label: "Convert", icon: ArrowLeftRight },
  { href: "/image-cropper", label: "Crop", icon: Crop },
  { href: "/background-remover", label: "Remove background", icon: Eraser },
  { href: "/image-watermark", label: "Watermark", icon: Stamp },
];

function fileNameFor(item: TrayItem): string {
  return item.name;
}

export default function TrayPanel({ basePath, onPick }: { basePath: string; onPick: (file: File) => void }) {
  const tray = useTray();
  const pathname = usePathname() ?? "/";
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const thumbsRef = useRef<Record<string, string>>({});
  const [now, setNow] = useState(() => Date.now());

  const open = tray?.open ?? false;
  const items = tray?.items ?? [];

  // Keep one object URL per image for as long as the image stays in the list.
  // Rebuilding every URL whenever the list changes would make the browser
  // request a URL we just revoked, which shows up as a failed resource.
  useEffect(() => {
    if (!open) return;
    const previous = thumbsRef.current;
    const next: Record<string, string> = {};
    for (const item of items) {
      next[item.id] = previous[item.id] ?? URL.createObjectURL(item.blob);
    }
    for (const [id, url] of Object.entries(previous)) {
      if (!next[id]) URL.revokeObjectURL(url);
    }
    thumbsRef.current = next;
    setThumbs(next);
    setNow(Date.now());
  }, [open, items]);

  // Release the URLs only when this component goes away for good. Closing the
  // panel keeps them: the previews are already decoded, and revoking on close
  // races the browser mid-request.
  useEffect(() => () => {
    const stale = Object.values(thumbsRef.current);
    thumbsRef.current = {};
    for (const url of stale) URL.revokeObjectURL(url);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") tray?.setOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      const panel = panelRef.current;
      if (!panel) return;
      const target = event.target as Node;
      if (panel.contains(target)) return;
      // The header button owns its own toggle, so ignore clicks on it.
      if ((target as HTMLElement).closest?.("[data-tray-trigger]")) return;
      tray?.setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, tray]);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  const totalBytes = useMemo(() => items.reduce((sum, item) => sum + item.size, 0), [items]);

  if (!tray || !tray.available || !open) return null;

  const picking = tray.picking;

  function sendToTool(item: TrayItem, href: string) {
    if (href === pathname) {
      // Already here: load it into the tool in place, no page jump.
      const handled = dispatchTrayFile(new File([item.blob], fileNameFor(item), { type: item.type }));
      tray?.setOpen(false);
      if (!handled) tray?.announce("Open a tool on this page to use this image.");
      return;
    }
    window.location.assign(`${basePath}${href}?tray=${encodeURIComponent(item.id)}`);
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Tray"
      className="fixed right-3 top-[4.25rem] z-[60] flex max-h-[min(78vh,34rem)] w-[min(94vw,26rem)] flex-col overflow-hidden rounded-2xl border border-white/12 bg-charcoal-800 shadow-[0_24px_64px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] sm:right-6"
    >
      <div className="flex items-start gap-3 border-b border-white/10 px-4 py-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-cyan/10 text-accent-cyan" aria-hidden="true">
          <Inbox size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-accent-ivory">Tray</p>
          <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
            {items.length === 0
              ? "Kept in this browser only"
              : `${items.length} ${items.length === 1 ? "image" : "images"} · ${formatSize(totalBytes)} · in this browser only`}
          </p>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={() => tray.setOpen(false)}
          aria-label="Close Tray"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-muted-foreground transition hover:text-accent-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {picking ? (
          <p className="px-2 pb-2 pt-1 text-[11px] leading-4 text-muted-foreground">
            Pick an image to load it into this tool.
          </p>
        ) : null}

        {items.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-sm font-medium text-accent-ivory">Nothing saved yet</p>
            <p className="mx-auto mt-1 max-w-[17rem] text-xs leading-5 text-muted-foreground">
              Use <span className="text-accent-ivory">Save to Tray</span> on any result and it waits here, ready for the next tool. No uploading again.
            </p>
          </div>
        ) : (
          <ul className="space-y-1">
            {items.map((item) => {
              const thumb = thumbs[item.id];
              return (
                <li key={item.id} className="rounded-xl p-2 transition hover:bg-charcoal-900/60">
                  <div className="flex items-start gap-3">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element -- local object-URL thumbnail
                      <img src={thumb} alt="" className="h-12 w-12 shrink-0 rounded-lg border border-white/10 bg-charcoal-900 object-cover" />
                    ) : (
                      <span className="h-12 w-12 shrink-0 rounded-lg border border-white/10 bg-charcoal-900" aria-hidden="true" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-accent-ivory">{item.name}</p>
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        {trayItemMeta(item, now)}
                        {item.source ? ` · ${item.source}` : ""}
                      </p>

                      {picking ? (
                        <button
                          type="button"
                          onClick={async () => {
                            onPick(new File([item.blob], fileNameFor(item), { type: item.type }));
                          }}
                          className="mt-2 inline-flex min-h-9 items-center justify-center rounded-lg bg-accent-cyan px-3 text-xs font-semibold text-charcoal-900 transition hover:brightness-110 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"
                        >
                          Use this image
                        </button>
                      ) : (
                        <div className="mt-2 flex flex-wrap items-center gap-1">
                          {toolTargets.map(({ href, label, icon: Icon }) => {
                            const current = href === pathname;
                            return (
                              <button
                                key={href}
                                type="button"
                                onClick={() => sendToTool(item, href)}
                                title={current ? `Use in this ${label.toLowerCase()} now` : `Open in ${label.toLowerCase()}`}
                                aria-label={current ? `Use ${item.name} in this tool` : `Open ${item.name} in ${label}`}
                                className={`inline-flex h-7 w-7 items-center justify-center rounded-md border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan ${current ? "border-accent-cyan/60 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground hover:border-accent-cyan/50 hover:text-accent-ivory"}`}
                              >
                                <Icon size={13} aria-hidden="true" />
                              </button>
                            );
                          })}
                          <a
                            href={thumb}
                            download={item.name}
                            aria-label={`Download ${item.name}`}
                            title="Download"
                            className="ml-0.5 inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-muted-foreground transition hover:border-accent-cyan/50 hover:text-accent-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan"
                          >
                            <ArrowDownToLine size={13} aria-hidden="true" />
                          </a>
                          <button
                            type="button"
                            onClick={() => void tray.remove(item.id)}
                            aria-label={`Remove ${item.name} from the Tray`}
                            title="Remove from Tray"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-muted-foreground transition hover:border-white/10 hover:text-accent-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan"
                          >
                            <X size={13} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-white/10 px-3 py-2">
        <p className="text-[10px] leading-4 text-muted-foreground">Stored on your device. Keeps the last 12 images.</p>
        {items.length > 0 ? (
          <button
            type="button"
            onClick={() => void tray.clear()}
            className="shrink-0 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition hover:text-accent-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan"
          >
            Clear all
          </button>
        ) : null}
      </div>
    </div>
  );
}
