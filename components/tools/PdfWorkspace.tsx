"use client";

import { countUsage } from "@/lib/usage-counter";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { AlertCircle, ArrowDownToLine, CheckCircle2, FileImage, FilePlus2, LoaderCircle, Trash2, Upload, X } from "lucide-react";
import type { PdfOrientation, PdfPageSize } from "@/lib/pdf-tools";

type Operation = "images-to-pdf" | "merge" | "split" | "to-images" | "compress";
type Output = { id: string; name: string; blob: Blob; url: string; originalBytes?: number; reduced?: boolean };
type QueueItem = { id: string; file: File; error?: string };
const MAX_FILES = 10;
const MAX_FILE_BYTES = 30 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
function isPdf(file: File) { return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"); }
function isImage(file: File) { return ["image/jpeg", "image/png", "image/webp", "image/avif", "image/bmp"].includes(file.type) || /\.(jpe?g|png|webp|avif|bmp)$/i.test(file.name); }

export default function PdfWorkspace({ compact = false, initialOperation = "images-to-pdf", headingLevel = "h1" }: { compact?: boolean; initialOperation?: Operation; headingLevel?: "h1" | "h2" }) {
  const [operation, setOperation] = useState<Operation>(initialOperation);
  const [items, setItems] = useState<QueueItem[]>([]);
  const [outputs, setOutputs] = useState<Output[]>([]);
  const [busy, setBusy] = useState(false);
  const [activeFile, setActiveFile] = useState("");
  const [notice, setNotice] = useState("");
  const [range, setRange] = useState("1");
  const [pageSize, setPageSize] = useState<PdfPageSize>("a4");
  const [orientation, setOrientation] = useState<PdfOrientation>("auto");
  const [renderFormat, setRenderFormat] = useState<"image/jpeg" | "image/png">("image/jpeg");
  const inputRef = useRef<HTMLInputElement>(null);
  const outputRef = useRef<Output[]>([]);
  const mountedRef = useRef(false);
  const compressorRef = useRef<{ terminate: () => void } | null>(null);
  outputRef.current = outputs;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      compressorRef.current?.terminate();
      compressorRef.current = null;
      outputRef.current.forEach((output) => URL.revokeObjectURL(output.url));
    };
  }, []);

  function clearOutputs() {
    outputs.forEach((output) => URL.revokeObjectURL(output.url));
    setOutputs([]);
  }
  function setTask(next: Operation) {
    if (busy) return;
    setOperation(next);
    clearOutputs();
    setNotice("");
    setItems((current) => current.filter((item) => !item.error && (next === "images-to-pdf" ? isImage(item.file) : isPdf(item.file))));
  }
  function addFiles(list: FileList | File[]) {
    const validForTask = Array.from(list).filter((file) => operation === "images-to-pdf" ? isImage(file) : isPdf(file));
    const unsupported = list.length - validForTask.length;
    const slots = Math.max(0, MAX_FILES - items.length);
    const selected = validForTask.slice(0, slots);
    const additions: QueueItem[] = selected.map((file) => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}-${file.name}`, file, error: file.size > MAX_FILE_BYTES ? `Over the ${MAX_FILE_BYTES / 1024 / 1024} MB limit.` : undefined }));
    setItems((current) => [...current, ...additions]);
    const skipped = validForTask.length - selected.length;
    setNotice(unsupported ? `${unsupported} file(s) do not match this PDF task.` : skipped ? `${skipped} file(s) skipped; the queue limit is ${MAX_FILES}.` : "");
    clearOutputs();
  }
  function onChoose(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) addFiles(event.target.files);
    event.target.value = "";
  }
  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!busy) addFiles(event.dataTransfer.files);
  }
  function removeItem(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
    clearOutputs();
  }
  function addOutput(name: string, blob: Blob, originalBytes?: number, reduced?: boolean) {
    if (!mountedRef.current) return;
    setOutputs((current) => [...current, { id: `${Date.now()}-${Math.random()}`, name, blob, url: URL.createObjectURL(blob), originalBytes, reduced }]);
  }

  async function process() {
    if (busy) return;
    const valid = items.filter((item) => !item.error);
    if (!valid.length) { setNotice("Add valid files to start."); return; }
    setBusy(true);
    clearOutputs();
    setNotice("");
    setActiveFile("");
    try {
      if (operation === "compress") {
        const { createPdfCompressor } = await import("@/lib/pdf-compress");
        const compressor = await createPdfCompressor();
        if (!mountedRef.current) { compressor.terminate(); return; }
        compressorRef.current = compressor;
        const failures: string[] = [];
        let successCount = 0;
        try {
          for (const item of valid) {
            if (!mountedRef.current) break;
            setActiveFile(item.file.name);
            try {
              const result = await compressor.compress(item.file);
              const base = item.file.name.replace(/\.pdf$/i, "").replace(/[\\/:*?\"<>|]/g, "-") || "document";
              addOutput(`${base}-optimized.pdf`, result.blob, result.originalBytes, result.reduced);
              successCount += 1;
              if (result.warnings.length) failures.push(`${item.file.name}: ${result.warnings.join("; ")}`);
            } catch (error) {
              failures.push(`${item.file.name}: ${error instanceof Error ? error.message : "could not optimize this PDF"}`);
            }
          }
        } finally {
          compressor.terminate();
          if (compressorRef.current === compressor) compressorRef.current = null;
        }
        if (successCount > 0) countUsage("pdf_compression");
        if (mountedRef.current && failures.length) setNotice(failures.join(" · "));
      } else {
        const pdfTools = await import("@/lib/pdf-tools");
      if (operation === "images-to-pdf") {
        const blob = await pdfTools.imagesToPdf(valid.map((item) => item.file), pageSize, orientation);
        addOutput("images.pdf", blob);
        countUsage("pdf_conversion");
      } else if (operation === "merge") {
        const blob = await pdfTools.mergePdfs(valid.map((item) => item.file));
        addOutput("merged.pdf", blob);
        countUsage("pdf_merge");
      } else if (operation === "split") {
        if (valid.length !== 1) throw new Error("Choose one PDF for page extraction at a time.");
        const result = await pdfTools.extractPdfPages(valid[0].file, range);
        addOutput(result.name, result.blob);
        countUsage("pdf_extraction");
      } else {
        let renderedAny = false;
        for (const item of valid) {
          const rendered = await pdfTools.renderPdfPages(item.file, renderFormat);
          rendered.forEach((result) => addOutput(result.name, result.blob));
          renderedAny ||= rendered.length > 0;
        }
        if (renderedAny) countUsage("pdf_conversion");
      }
      }
    } catch (error) {
      if (mountedRef.current) setNotice(error instanceof Error ? error.message : "Could not process these files.");
    } finally {
      if (mountedRef.current) { setBusy(false); setActiveFile(""); }
    }
  }
  function downloadAll() {
    outputs.forEach((output, index) => window.setTimeout(() => {
      const anchor = document.createElement("a");
      anchor.href = output.url;
      anchor.download = output.name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    }, index * 180));
  }

  const taskCopy: Record<Operation, { label: string; description: string }> = {
    "images-to-pdf": { label: "Images to PDF", description: "Combine JPEG, PNG, WebP, AVIF, or BMP images into one PDF, one image per page. Animated GIF and TIFF/HEIC inputs are not accepted. Non-PNG transparency is flattened onto white." },
    merge: { label: "Merge PDFs", description: "Combine PDFs in the order shown below." },
    split: { label: "Extract pages", description: "Create a new PDF from selected page numbers or ranges." },
    "to-images": { label: "PDF to images", description: "Render each page to an individual image file." },
    compress: { label: "Compress PDFs", description: "Run a local, lossless structural optimization in a Web Worker. It never resamples pages; if an optimized file would be larger, the original bytes are kept. Photo-heavy PDFs may see little or no reduction." },
  };
  const acceptsImages = operation === "images-to-pdf";
  const canProcess = items.some((item) => !item.error) && !busy && (operation !== "merge" || items.filter((item) => !item.error).length > 1);

  return (
    <section aria-label="PDF tools" className={`mx-auto max-w-6xl px-4 pb-16 sm:px-6 ${compact ? "pt-8 sm:pt-10" : "pt-28 sm:pt-36"}`}>
      <header className="mx-auto max-w-6xl text-left">
        {headingLevel === "h1" ? <h1 className="font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">{operation === "compress" ? "Compress PDF files" : "Work with PDF files"}</h1> : <h2 className="font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">{operation === "compress" ? "Compress PDF files" : "Work with PDF files"}</h2>}
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{operation === "compress" ? "Optimize a PDF locally without resampling its pages. Review the actual size change before downloading." : "Create PDFs from images, reduce file size losslessly, combine documents, extract pages, or render pages as images."}</p>
      </header>
      <ol aria-label="Progress" className="mt-5 flex flex-wrap items-center gap-2 text-xs font-medium">
        {[
          { label: "Add files", state: items.length ? "done" : "current" },
          { label: operation === "compress" ? "Compress" : "Process", state: outputs.length ? "done" : items.length ? "current" : "todo" },
          { label: "Download", state: outputs.length ? "current" : "todo" },
        ].map((step, index) => (
          <li key={step.label} aria-current={step.state === "current" ? "step" : undefined} className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 ${step.state === "done" ? "border-accent-emerald/40 bg-accent-emerald/10 text-accent-emerald" : step.state === "current" ? "border-accent-cyan/50 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground"}`}>
            {step.state === "done" ? <CheckCircle2 size={13} aria-hidden="true" /> : <span aria-hidden="true" className="tabular-nums">{index + 1}</span>}
            <span>{step.label}</span>
            <span className="sr-only">{step.state === "done" ? "(done)" : step.state === "current" ? "(current step)" : ""}</span>
          </li>
        ))}
      </ol>
      <div className="glass-surface mt-8 overflow-hidden rounded-2xl border border-border">
        <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
          <div className="min-w-0 p-4 sm:p-7">
            <label className="text-sm font-semibold text-accent-ivory" htmlFor="pdf-task">Choose a PDF task</label>
            <select id="pdf-task" value={operation} disabled={busy} onChange={(event) => setTask(event.target.value as Operation)} className="mt-2 h-11 w-full rounded-lg border border-border bg-charcoal-900 px-3 text-sm text-accent-ivory transition focus:border-accent-cyan/60 focus:outline-none">
              {Object.entries(taskCopy).map(([key, task]) => <option key={key} value={key}>{task.label}</option>)}
            </select>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">{taskCopy[operation].description}</p>
            <div onDragOver={(event) => event.preventDefault()} onDrop={onDrop} className="relative mt-5 rounded-2xl border-2 border-dashed border-border bg-charcoal-900/40 p-5 text-center transition hover:border-accent-cyan/60 sm:p-7">
              <div className="pointer-events-none mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-cyan/10 text-accent-cyan"><Upload size={22}/></div>
              <h2 className="pointer-events-none mt-3 text-base font-semibold text-accent-ivory">Drop {acceptsImages ? "images" : "PDF files"} here</h2>
              <p className="pointer-events-none mt-1 text-xs text-muted-foreground">or browse · up to {MAX_FILES} files · 30 MB each</p>
              <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50"><FilePlus2 size={16}/> Browse files</button>
              <input ref={inputRef} type="file" accept={acceptsImages ? ".jpg,.jpeg,.png,.webp,.avif,.bmp,image/jpeg,image/png,image/webp,image/avif,image/bmp" : ".pdf,application/pdf"} multiple={operation === "images-to-pdf" || operation === "merge" || operation === "to-images" || operation === "compress"} disabled={busy} onChange={onChoose} className="sr-only" aria-label={`Choose ${acceptsImages ? "images" : "PDF files"}`} />
            </div>
            {notice && <p role="status" className="mt-3 flex items-start gap-2 text-xs text-accent-orange"><AlertCircle size={15} className="mt-0.5 shrink-0"/>{notice}</p>}
            {busy && operation === "compress" && <div className="mt-3 rounded-xl border border-border bg-charcoal-900/40 p-3" aria-live="polite"><p className="flex items-center gap-2 text-xs text-accent-ivory"><LoaderCircle size={14} className="animate-spin"/> Optimizing {activeFile || "PDFs"} in a local worker…</p><progress className="mt-2 h-2 w-full accent-accent-cyan" aria-label="PDF optimization in progress"/></div>}
            <div className="mt-5 space-y-4 rounded-2xl border border-border bg-charcoal-900/35 p-4 sm:p-5">
              {operation === "images-to-pdf" && <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="text-xs font-medium text-muted-foreground" htmlFor="pdf-page-size">Page size</label><select id="pdf-page-size" value={pageSize} onChange={(event) => setPageSize(event.target.value as PdfPageSize)} className="mt-1.5 h-10 w-full rounded-lg border border-border bg-charcoal-800 px-3 text-sm text-accent-ivory"><option value="a4">A4</option><option value="letter">US Letter</option><option value="fit">Fit page to image</option></select></div>
                {pageSize !== "fit" && <div><label className="text-xs font-medium text-muted-foreground" htmlFor="pdf-orientation">Orientation</label><select id="pdf-orientation" value={orientation} onChange={(event) => setOrientation(event.target.value as PdfOrientation)} className="mt-1.5 h-10 w-full rounded-lg border border-border bg-charcoal-800 px-3 text-sm text-accent-ivory"><option value="auto">Match each image</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></div>}
              </div>}
              {operation === "split" && <div><label className="text-xs font-medium text-muted-foreground" htmlFor="pdf-page-range">Pages or ranges</label><input id="pdf-page-range" value={range} onChange={(event) => setRange(event.target.value)} placeholder="1, 3-5" className="mt-1.5 h-10 w-full rounded-lg border border-border bg-charcoal-800 px-3 text-sm text-accent-ivory"/><p className="mt-1 text-[11px] text-muted-foreground">Example: 1, 3-5 creates a PDF with those selected pages.</p></div>}
              {operation === "to-images" && <div><label className="text-xs font-medium text-muted-foreground" htmlFor="pdf-render-format">Image format</label><select id="pdf-render-format" value={renderFormat} onChange={(event) => setRenderFormat(event.target.value as "image/jpeg" | "image/png")} className="mt-1.5 h-10 w-full rounded-lg border border-border bg-charcoal-800 px-3 text-sm text-accent-ivory"><option value="image/jpeg">JPEG · smaller</option><option value="image/png">PNG · lossless</option></select></div>}
              <button type="button" disabled={!canProcess} onClick={process} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45">{busy ? <><LoaderCircle size={17} className="animate-spin"/> Processing…</> : <><ArrowDownToLine size={17}/>{taskCopy[operation].label}</>}</button>
              <p className="text-center text-[11px] leading-4 text-muted-foreground">Runs in this browser. Password-protected or damaged PDFs are reported instead of silently skipped.</p>
            </div>
          </div>
          <aside className="min-w-0 border-t border-border bg-charcoal-900/20 p-4 sm:p-7 lg:border-l lg:border-t-0">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold text-accent-ivory">File queue</h2><p className="mt-1 text-xs text-muted-foreground">{items.length ? `${items.length} of ${MAX_FILES} · ${formatBytes(items.reduce((sum, item) => sum + item.file.size, 0))}` : "Add files to get started"}</p></div>{items.length > 0 && <button type="button" disabled={busy} onClick={() => { setItems([]); clearOutputs(); }} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-muted-foreground hover:text-accent-ivory disabled:opacity-40"><Trash2 size={14}/> Clear queue</button>}</div>
            {!items.length && <div className="mt-5 flex min-h-64 flex-col items-center justify-center rounded-2xl border border-border bg-charcoal-800/40 px-5 text-center"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><FileImage size={22}/></div><p className="mt-4 text-sm font-medium text-accent-ivory">Your files stay local</p><p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">Select a task and add images or PDFs. Files are processed in your browser.</p></div>}
            {items.length > 0 && <ul className="mt-4 space-y-2">{items.map((item, index) => <li key={item.id} className="flex items-start gap-3 rounded-xl border border-border bg-charcoal-800/40 p-3"><FileImage size={17} className="mt-0.5 shrink-0 text-accent-cyan"/><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-accent-ivory">{index + 1}. {item.file.name}</p><p className="mt-1 text-[11px] text-muted-foreground">{isPdf(item.file) ? "PDF" : item.file.type || "Image"} · {formatBytes(item.file.size)}{item.error ? ` · ${item.error}` : " · Ready"}</p></div><button type="button" disabled={busy} onClick={() => removeItem(item.id)} aria-label={`Remove ${item.file.name}`} className="toolbar-icon h-8 w-8 shrink-0"><X size={15}/></button></li>)}</ul>}
            {outputs.length > 0 && <div className="mt-5 border-t border-border pt-4"><div className="flex items-center justify-between gap-3"><h3 className="text-sm font-semibold text-accent-ivory">Results · {outputs.length}</h3>{outputs.length > 1 && <button type="button" onClick={downloadAll} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-accent-cyan/30 px-3 text-xs font-semibold text-accent-cyan"><ArrowDownToLine size={14}/> Download all</button>}</div><ul className="mt-3 space-y-2">{outputs.map((output) => <li key={output.id} className="flex items-center gap-3 rounded-xl border border-accent-emerald/20 bg-accent-emerald/5 p-3"><FileImage size={16} className="shrink-0 text-accent-emerald"/><span className="min-w-0 flex-1 truncate text-xs text-accent-ivory">{output.name} · {formatBytes(output.blob.size)}{output.originalBytes !== undefined && (output.reduced ? ` · ${Math.round((1 - output.blob.size / output.originalBytes) * 100)}% smaller` : " · no reduction; original retained")}</span><a href={output.url} download={output.name} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-accent-cyan px-3 text-xs font-semibold text-charcoal-900 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"><ArrowDownToLine size={13}/> Save</a></li>)}</ul></div>}
          </aside>
        </div>
      </div>
    </section>
  );
}
