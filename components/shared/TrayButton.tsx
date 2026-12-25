"use client";

import { useEffect, useRef } from "react";
import { Inbox } from "lucide-react";
import { useTray } from "@/lib/tray-context";

/** Header entry point for the Tray. Hidden entirely when the browser cannot store one. */
export default function TrayButton() {
  const tray = useTray();
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (wasOpen.current && !tray?.open) buttonRef.current?.focus();
    wasOpen.current = tray?.open ?? false;
  }, [tray?.open]);

  if (!tray || !tray.available) return null;

  const count = tray.items.length;
  const label = count > 0 ? `Tray, ${count} ${count === 1 ? "image" : "images"}` : "Tray, empty";

  return (
    <button
      ref={buttonRef}
      type="button"
      data-tray-trigger
      onClick={() => tray.setOpen(!tray.open)}
      aria-expanded={tray.open}
      aria-label={label}
      title="Tray — images you can reuse in any tool"
      className={`relative hidden h-10 items-center gap-1.5 rounded-lg border px-2.5 sm:inline-flex text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan sm:px-3 ${tray.open ? "border-accent-cyan/60 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 bg-charcoal-800 text-muted-foreground hover:text-accent-ivory"}`}
    >
      <Inbox size={15} aria-hidden="true" />
      <span>Tray</span>
      {count > 0 ? (
        <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-cyan px-1 text-[10px] font-bold tabular-nums text-charcoal-900">
          {count}
        </span>
      ) : null}
    </button>
  );
}
