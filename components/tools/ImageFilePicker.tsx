"use client";

import { useState, type ChangeEvent, type DragEvent } from "react";
import { Upload, X } from "lucide-react";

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
};

export default function ImageFilePicker({ accept, title, description, onFile, compact = false, disabled = false, fileInfo, onClear }: ImageFilePickerProps) {
  const [dragging, setDragging] = useState(false);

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
        <label
          className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-charcoal-900 px-3 text-xs font-medium text-accent-ivory transition hover:border-accent-cyan/50 focus-within:outline focus-within:outline-2 focus-within:outline-accent-cyan ${disabled ? "cursor-not-allowed" : ""}`}
        >
          <Upload size={13} aria-hidden="true" /> Replace image
          <input className="sr-only" type="file" accept={accept} disabled={disabled} onChange={choose} />
        </label>
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-xs text-muted-foreground transition hover:text-accent-orange"
          >
            <X size={13} aria-hidden="true" /> Clear
          </button>
        ) : null}
      </div>
    );
  }

  const layout = compact
    ? "min-h-12 flex-row flex-wrap gap-2 px-3 py-2 text-sm"
    : "min-h-[15rem] flex-col gap-2 p-5 text-center sm:min-h-[18rem] sm:p-7";

  return (
    <label
      onDragOver={dragOver}
      onDragLeave={() => setDragging(false)}
      onDrop={drop}
      className={`flex cursor-pointer items-center justify-center rounded-xl border border-dashed px-3 transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-accent-cyan ${layout} ${dragging ? "border-accent-cyan bg-accent-cyan/10" : "border-border bg-charcoal-900/40 hover:border-accent-cyan/60"} ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
    >
      <Upload size={compact ? 16 : 24} className="shrink-0 text-accent-cyan" aria-hidden="true" />
      <span className="text-sm font-semibold text-accent-ivory">{dragging ? "Drop image here" : title}</span>
      {!compact && <span className="max-w-sm text-xs leading-5 text-muted-foreground">{description}</span>}
      {!compact && (
        <span aria-hidden="true" className="pointer-events-none mt-2 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-accent-cyan px-4 text-xs font-semibold text-charcoal-900 transition group-hover:brightness-110">
          <Upload size={14} /> Add image
        </span>
      )}
      {compact && <span className="basis-full text-center text-[11px] text-muted-foreground">{description}</span>}
      <input className="sr-only" type="file" accept={accept} disabled={disabled} onChange={choose} />
    </label>
  );
}
