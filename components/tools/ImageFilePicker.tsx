"use client";

import { useState, type ChangeEvent, type DragEvent } from "react";
import { ImagePlus, Inbox, Upload, X } from "lucide-react";
import { useTray } from "@/lib/tray-context";
import { useTrayHandoff } from "@/lib/use-tray-handoff";

type ImageFilePickerProps = {
  accept: string;
  title: string;
  description: string;
  onFile: (file: File) => void | Promise<void>;
  compact?: boolean;
  disabled?: boolean;
  /** When set, the big dropzone collapses into a slim loaded-file row with Replace/Clear buttons. */
  fileInfo?: { name: string; meta?: string; thumbUrl?: string };
  /** Enables the loaded row's Clear button. */
  onClear?: () => void;
  /** Primary action label in the dropzone (default "Add image"). */
  actionLabel?: string;
  /** Replace action label in the loaded row (default "Replace image"). */
  replaceLabel?: string;
};

export default function ImageFilePicker({ accept, title, description, onFile, compact = false, disabled = false, fileInfo, onClear, actionLabel = "Add image", replaceLabel = "Replace image" }: ImageFilePickerProps) {
  const [dragging, setDragging] = useState(false);
  const tray = useTray();
  // The Tray holds images only, so tools that take other files never offer it.
  const trayEnabled = accept.includes("image");
  const showTray = trayEnabled && Boolean(tray?.available) && (tray?.items.length ?? 0) > 0 && !disabled;
  // Lets a Tray image arrive here from another page without a fresh upload.
  const handoffRef = useTrayHandoff<HTMLDivElement>((file) => void onFile(file));

  function pickFromTray() {
    if (!tray || disabled) return;
    tray.requestPick((file) => void onFile(file));
  }

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void onFile(file);
  }

  function dragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    if (!disabled) setDragging(true);
  }

  function drop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragging(false);
    if (!disabled) {
      const file = event.dataTransfer.files[0];
      if (file) void onFile(file);
    }
  }

  if (fileInfo) {
    return (
      <div
        ref={handoffRef}
        onDragOver={dragOver}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
        className={`flex flex-wrap items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${dragging ? "border-accent-cyan bg-accent-cyan/10" : "border-border bg-charcoal-900/40 hover:border-accent-cyan/50"} ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
      >
        {fileInfo.thumbUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local object-URL thumbnail
          <img src={fileInfo.thumbUrl} alt="" className="h-11 w-11 shrink-0 rounded-lg border border-border object-cover" />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-charcoal-800" aria-hidden="true">
            <Upload size={15} className="text-accent-cyan" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-accent-ivory">{fileInfo.name}</p>
          {fileInfo.meta ? <p className="truncate text-[11px] text-muted-foreground">{fileInfo.meta}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showTray ? (
            <button
              type="button"
              onClick={pickFromTray}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-charcoal-800 px-3 text-xs font-semibold text-muted-foreground transition hover:border-accent-cyan/60 hover:text-accent-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"
            >
              <Inbox size={14} aria-hidden="true" /> From Tray
            </button>
          ) : null}
          <label
            className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-charcoal-800 px-3.5 text-xs font-semibold text-accent-ivory transition hover:border-accent-cyan/60 hover:bg-charcoal-800/80 active:scale-[0.98] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-cyan ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
          >
            <Upload size={14} aria-hidden="true" /> {replaceLabel}
            <input className="sr-only" type="file" accept={accept} disabled={disabled} onChange={choose} />
          </label>
          {onClear ? (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-transparent px-3 text-xs font-medium text-muted-foreground transition hover:border-border hover:text-accent-orange active:scale-[0.98]"
            >
              <X size={14} aria-hidden="true" /> Clear
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const layout = compact
    ? "min-h-12 flex-row flex-wrap gap-2 px-3 py-2 text-sm"
    : "min-h-[15rem] flex-col gap-2 p-5 text-center sm:min-h-[18rem] sm:p-7";

  return (
    <div ref={handoffRef} className="space-y-2">
    <label
      onDragOver={dragOver}
      onDragLeave={() => setDragging(false)}
      onDrop={drop}
      className={`group flex cursor-pointer items-center justify-center rounded-xl border border-dashed px-3 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-cyan ${layout} ${dragging ? "border-accent-cyan bg-accent-cyan/10" : "border-border bg-charcoal-900/40 hover:border-accent-cyan/60"} ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
    >
      <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-2xl bg-accent-cyan/10 text-accent-cyan ${compact ? "h-8 w-8" : "h-14 w-14"}`}>
        <Upload size={compact ? 15 : 22} />
      </span>
      <span className="text-sm font-semibold text-accent-ivory">{dragging ? "Drop image here" : title}</span>
      {!compact && (
        <span aria-hidden="true" className="pointer-events-none inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent-cyan px-5 text-sm font-bold text-charcoal-900 transition group-hover:brightness-110 active:scale-[0.99]">
          <ImagePlus size={16} /> {actionLabel}
        </span>
      )}
      {!compact && <span className="max-w-sm text-xs leading-5 text-muted-foreground">{description}</span>}
      {compact && <span className="basis-full text-center text-[11px] text-muted-foreground">{description}</span>}
      <input className="sr-only" type="file" accept={accept} disabled={disabled} onChange={choose} />
    </label>
    {showTray ? (
      <button
        type="button"
        onClick={pickFromTray}
        className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-charcoal-800/60 px-3 text-xs font-semibold text-muted-foreground transition hover:border-accent-cyan/60 hover:text-accent-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"
      >
        <Inbox size={14} aria-hidden="true" /> Use an image from the Tray
      </button>
    ) : null}
    </div>
  );
}
