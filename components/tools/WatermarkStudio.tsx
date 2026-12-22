"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Eraser, Stamp, type LucideIcon } from "lucide-react";
import ImageWatermark from "@/components/tools/ImageWatermark";
import WatermarkRemover from "@/components/tools/WatermarkRemover";

type WatermarkView = "add" | "remove";

const views: { id: WatermarkView; label: string; icon: LucideIcon }[] = [
  { id: "add", label: "Add watermark", icon: Stamp },
  { id: "remove", label: "Remove watermark", icon: Eraser },
];

/**
 * One Watermark workspace with two modes: add a text watermark or remove an
 * unwanted one. Both tools stay mounted so switching modes preserves state.
 */
export default function WatermarkStudio({ headingLevel = "h1", initialView = "add" }: { headingLevel?: "h1" | "h2"; initialView?: WatermarkView } = {}) {
  const [view, setView] = useState<WatermarkView>(initialView);
  const tabs = useRef<Record<WatermarkView, HTMLButtonElement | null>>({ add: null, remove: null });

  const addActive = view === "add";
  const title = addActive ? "Watermark images online" : "Remove watermarks online";
  const lead = addActive
    ? "Stamp text over a photo, adjust the look with a live preview, and download the result. Everything stays in your browser."
    : "Brush over an unwanted watermark, stamp or text overlay — the marked area is rebuilt from the pixels around it, right in your browser.";

  function select(next: WatermarkView, focus = false) {
    setView(next);
    if (focus) tabs.current[next]?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      select(addActive ? "remove" : "add", true);
    } else if (event.key === "Home") {
      event.preventDefault();
      select("add", true);
    } else if (event.key === "End") {
      event.preventDefault();
      select("remove", true);
    }
  }

  const tabClass = (selected: boolean) => `glass-seg inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan sm:px-5 ${selected ? "text-accent-ivory" : "text-muted-foreground hover:text-accent-ivory"}`;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <header className="mx-auto max-w-7xl pt-8 text-left">
        {headingLevel === "h1" ? <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">{title}</h1> : <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">{title}</h2>}
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{lead}</p>
      </header>

      <div role="tablist" aria-label="Watermark mode" className="glass-surface glass-deck mt-6 inline-flex gap-1.5 rounded-2xl p-2">
        {views.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            ref={(node) => { tabs.current[id] = node; }}
            type="button"
            role="tab"
            id={`wm-${id}-tab`}
            aria-selected={view === id}
            aria-controls={`wm-${id}-panel`}
            tabIndex={view === id ? 0 : -1}
            onClick={() => select(id)}
            onKeyDown={onKeyDown}
            className={tabClass(view === id)}
          >
            <Icon size={16} aria-hidden="true" /><span>{label}</span>
          </button>
        ))}
      </div>

      <div role="tabpanel" id="wm-add-panel" aria-labelledby="wm-add-tab" hidden={!addActive}>
        <ImageWatermark headingLevel="h2" layout="panel" />
      </div>
      <div role="tabpanel" id="wm-remove-panel" aria-labelledby="wm-remove-tab" hidden={addActive}>
        <WatermarkRemover headingLevel="h2" layout="panel" />
      </div>
    </div>
  );
}
