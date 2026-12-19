"use client";

import { useState, type ChangeEvent, type DragEvent } from "react";
import { Upload } from "lucide-react";

type ImageFilePickerProps = {
  accept: string;
  title: string;
  description: string;
  onFile: (file: File) => void | Promise<void>;
  compact?: boolean;
  disabled?: boolean;
};

export default function ImageFilePicker({ accept, title, description, onFile, compact = false, disabled = false }: ImageFilePickerProps) {
  const [dragging, setDragging] = useState(false);

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void onFile(file);
  }

  function dragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    if (!disabled) setDragging(true);
  }

  function drop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (!disabled) {
      const file = event.dataTransfer.files[0];
      if (file) void onFile(file);
    }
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
      {compact && <span className="basis-full text-center text-[11px] text-muted-foreground">{description}</span>}
      <input className="sr-only" type="file" accept={accept} disabled={disabled} onChange={choose} />
    </label>
  );
}
