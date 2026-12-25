"use client";

import { useState } from "react";
import { Check, Inbox, LoaderCircle } from "lucide-react";
import { useTray } from "@/lib/tray-context";

type SaveToTrayButtonProps = {
  /** Called on click, so a large result is only produced when the user asks for it. */
  getBlob: () => Promise<Blob> | Blob;
  name: string;
  /** Shown in the Tray panel: "Image compressor", "Pixel editor", ... */
  source: string;
  /** Compact icon-only variant for dense result rows. */
  compact?: boolean;
  className?: string;
};

/**
 * Saves a finished result into the Tray so the next tool can pick it up
 * without the user uploading the file again.
 */
export default function SaveToTrayButton({ getBlob, name, source, compact = false, className = "" }: SaveToTrayButtonProps) {
  const tray = useTray();
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");

  if (!tray || !tray.available) return null;

  async function handleClick() {
    if (state === "saving") return;
    setState("saving");
    try {
      const blob = await getBlob();
      const ok = await tray!.save({ blob, name, source });
      setState(ok ? "saved" : "failed");
    } catch {
      setState("failed");
      tray!.announce("The image could not be added to the Tray.");
    }
    setTimeout(() => setState("idle"), 2400);
  }

  const text = state === "saving" ? "Saving…" : state === "saved" ? "In Tray" : state === "failed" ? "Try again" : "Save to Tray";
  const Icon = state === "saving" ? LoaderCircle : state === "saved" ? Check : Inbox;

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      title={compact ? "Save to Tray" : undefined}
      aria-label={compact ? `Save ${name} to the Tray` : undefined}
      className={`inline-flex ${compact ? "h-10 w-10 justify-center" : "min-h-10 gap-1.5 px-3"} shrink-0 items-center rounded-lg border border-white/10 text-xs font-medium transition hover:border-accent-cyan/60 hover:text-accent-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan disabled:opacity-50 ${state === "saved" ? "text-accent-emerald" : "text-muted-foreground"} ${className}`}
    >
      <Icon size={14} className={state === "saving" ? "animate-spin" : undefined} aria-hidden="true" />
      {compact ? null : <span>{text}</span>}
    </button>
  );
}
