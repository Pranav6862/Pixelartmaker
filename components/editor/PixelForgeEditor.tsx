"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  FilePlus2,
  GitCompareArrows,
  Link2,
  Redo2,
  SlidersHorizontal,
  Undo2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import ControlPanel from "@/components/editor/ControlPanel";
import EditorCanvas from "@/components/editor/EditorCanvas";
import ExportPanel from "@/components/editor/ExportPanel";
import { DEFAULT_SETTINGS, keyOutBackground, type PixelRender, type PixelSettings } from "@/lib/pixel-art";

interface EditorProject {
  image: HTMLImageElement | null;
  imageData: string | null;
  fileName: string;
  fileSize: number;
  settings: PixelSettings;
}

type MobilePanel = "settings" | "exports" | null;

const initialProject: EditorProject = {
  image: null,
  imageData: null,
  fileName: "",
  fileSize: 0,
  settings: DEFAULT_SETTINGS,
};

function formatBytes(bytes: number): string {
  if (!bytes) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function PixelForgeEditor() {
  const [project, setProject] = useState<EditorProject>(initialProject);
  const projectRef = useRef(project);
  const undoStack = useRef<EditorProject[]>([]);
  const redoStack = useRef<EditorProject[]>([]);
  const lastEditAt = useRef(0);
  const settingsCommitTimer = useRef<number | null>(null);
  const lastSettingsCommitAt = useRef(0);
  const [rendered, setRendered] = useState<PixelRender | null>(null);
  const [comparison, setComparison] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);
  const [notice, setNotice] = useState("");
  const [shared, setShared] = useState(false);
  const [removeBg, setRemoveBg] = useState(false);
  const [form, setForm] = useState<"pixel" | "smooth">("pixel");
  const [keyed, setKeyed] = useState<HTMLCanvasElement | null>(null);

  const commit = useCallback((next: EditorProject, forceHistory = false) => {
    const previous = projectRef.current;
    const now = Date.now();
    const isNewImage = previous.imageData !== next.imageData;
    if (forceHistory || isNewImage || now - lastEditAt.current > 650) {
      undoStack.current = [...undoStack.current.slice(-29), previous];
    }
    lastEditAt.current = now;
    redoStack.current = [];
    projectRef.current = next;
    setProject(next);
  }, []);

  const clearPendingSettingsCommit = useCallback(() => {
    if (settingsCommitTimer.current !== null) {
      window.clearTimeout(settingsCommitTimer.current);
      settingsCommitTimer.current = null;
    }
  }, []);

  // Cancel any trailing settings commit when history or the image changes, so a
  // stale timer can never overwrite a fresh undo/redo/upload.
  useEffect(() => () => clearPendingSettingsCommit(), [clearPendingSettingsCommit]);

  const undo = useCallback(() => {
    clearPendingSettingsCommit();
    const previous = undoStack.current.pop();
    if (!previous) return;
    redoStack.current.push(projectRef.current);
    projectRef.current = previous;
    setProject(previous);
    setRendered(null);
    lastEditAt.current = 0;
  }, [clearPendingSettingsCommit]);

  const redo = useCallback(() => {
    clearPendingSettingsCommit();
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current.push(projectRef.current);
    projectRef.current = next;
    setProject(next);
    setRendered(null);
    lastEditAt.current = 0;
  }, [clearPendingSettingsCommit]);

  const handleSettingsChange = useCallback((settings: PixelSettings) => {
    // Throttle commits to at most one per 100ms (leading + trailing) so slider
    // drags stay smooth instead of re-rendering the full pipeline per event.
    // The project ref is only advanced inside commit(), keeping undo snapshots correct.
    const next = { ...projectRef.current, settings };
    const now = Date.now();
    if (now - lastSettingsCommitAt.current >= 100) {
      clearPendingSettingsCommit();
      lastSettingsCommitAt.current = now;
      commit(next);
    } else {
      clearPendingSettingsCommit();
      settingsCommitTimer.current = window.setTimeout(() => {
        settingsCommitTimer.current = null;
        lastSettingsCommitAt.current = Date.now();
        commit({ ...projectRef.current, settings });
      }, 100);
    }
  }, [commit, clearPendingSettingsCommit]);

  const handleImageUpload = useCallback((image: HTMLImageElement, fileName: string, dataUrl: string, fileSize: number) => {
    clearPendingSettingsCommit();
    setComparison(false);
    setRendered(null);
    commit({
      ...projectRef.current,
      image,
      imageData: dataUrl,
      fileName: fileName || "pixel-art-image",
      fileSize,
    }, true);
  }, [commit, clearPendingSettingsCommit]);

  const handleProcessed = useCallback((result: PixelRender | null) => {
    setRendered(result);
  }, []);

  // "Remove background" runs locally: flood-fill the solid background out from
  // the corners. The keyed cutout feeds both the pixel pipeline and the 3D.
  useEffect(() => {
    if (!project.image || !removeBg) {
      setKeyed(null);
      return;
    }
    let cancelled = false;
    const frame = window.requestAnimationFrame(() => {
      if (cancelled) return;
      try {
        const canvas = keyOutBackground(project.image!);
        if (!cancelled) setKeyed(canvas);
      } catch {
        if (!cancelled) setKeyed(null);
      }
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [project.image, removeBg]);

  const source = removeBg && keyed ? keyed : project.image;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (isTyping) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo(); else undo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [redo, undo]);

  const shareEditor = async () => {
    const url = `${window.location.origin}/dashboard`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "PixelForge", text: "Try this free pixel art editor.", url });
      } else {
        await navigator.clipboard.writeText(url);
        setShared(true);
        window.setTimeout(() => setShared(false), 2000);
      }
    } catch (caught) {
      if (caught instanceof Error && caught.name === "AbortError") return;
      setNotice("Could not open sharing. You can copy the editor URL from your browser.");
    }
  };

  const openImagePicker = () => document.getElementById("pixel-upload-input")?.click();
  const canUndo = undoStack.current.length > 0;
  const canRedo = redoStack.current.length > 0;

  const sourceControls = (
    <section className="pf-panel rounded-2xl border border-white/10 bg-charcoal-800 p-3.5">
      <div className="flex items-center gap-3">
        <div className="checkerboard h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-white/10">
          {project.imageData ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={project.imageData} alt="" className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-accent-ivory">{project.fileName || "No image selected"}</p>
          <p className="text-[11px] text-muted-foreground">
            {project.image ? `${project.image.naturalWidth} × ${project.image.naturalHeight}${project.fileSize ? ` · ${formatBytes(project.fileSize)}` : ""}` : "Drop an image in the workspace to start"}
          </p>
        </div>
        <button type="button" onClick={openImagePicker} disabled={!project.image} className="glass-btn shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium text-accent-ivory disabled:cursor-not-allowed disabled:opacity-40">Replace</button>
      </div>
      <button type="button" onClick={() => setRemoveBg((value) => !value)} aria-pressed={removeBg} disabled={!project.image} className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl border border-white/5 bg-charcoal-900 px-3 py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-40">
        <span>
          <strong className="block text-xs font-semibold text-accent-ivory">Remove background</strong>
          <small className="block text-[11px] text-muted-foreground">Clears a solid background to transparent, in this browser</small>
        </span>
        <span className={`pf-switch ${removeBg ? "pf-switch-on" : ""}`} aria-hidden="true"><span className="pf-switch-knob" /></span>
      </button>
    </section>
  );

  const formControls = (
    <section className="pf-panel rounded-2xl border border-white/10 bg-charcoal-800 p-3.5">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">3D form</p>
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-charcoal-900 p-1">
        <button type="button" onClick={() => setForm("pixel")} aria-pressed={form === "pixel"} className={`rounded-lg px-2 py-2 text-xs font-medium transition ${form === "pixel" ? "bg-accent-cyan/15 text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"}`}>Pixel blocks</button>
        <button type="button" onClick={() => setForm("smooth")} aria-pressed={form === "smooth"} className={`rounded-lg px-2 py-2 text-xs font-medium transition ${form === "smooth" ? "bg-accent-cyan/15 text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"}`}>Smooth solid</button>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">Pixel blocks rebuild your styled pixels as 3D cubes. Smooth solid inflates the image itself into a solid object.</p>
    </section>
  );

  return (
    <div className="min-h-screen bg-charcoal-900 text-accent-ivory">
      <Navbar />
      <main className="flex min-h-screen flex-col pt-16">
        <div className="sticky top-16 z-30 flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-white/5 bg-charcoal-900/95 px-3 py-2 backdrop-blur sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <Link href="/" aria-label="Back to home" className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-charcoal-700 hover:text-accent-ivory sm:flex">
              <ArrowLeft size={17} />
            </Link>
            <div className="flex min-w-0 items-center gap-2 rounded-lg border border-white/5 bg-charcoal-800 px-3 py-2 text-xs text-muted-foreground">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${project.image ? "bg-accent-emerald" : "bg-muted-foreground"}`} />
              <span className="max-w-[130px] truncate sm:max-w-[240px]">{project.fileName || "No image selected"}</span>
            </div>
            <span className="mx-1 hidden h-5 w-px bg-white/10 sm:block" />
            <div className="hidden items-center gap-1 sm:flex">
              <button type="button" onClick={undo} disabled={!canUndo} title="Undo (Ctrl/⌘ Z)" aria-label="Undo" className="glass-btn toolbar-icon"><Undo2 size={17} /></button>
              <button type="button" onClick={redo} disabled={!canRedo} title="Redo (Ctrl/⌘ Shift Z)" aria-label="Redo" className="glass-btn toolbar-icon"><Redo2 size={17} /></button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setComparison((value) => !value)}
              disabled={!project.image}
              aria-pressed={comparison}
              className={`glass-btn inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition sm:px-3 ${comparison ? "text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"} disabled:cursor-not-allowed disabled:opacity-40`}
            ><GitCompareArrows size={15} /><span className="hidden sm:inline">Compare</span></button>
            <button type="button" onClick={shareEditor} aria-label="Copy link" title="Copy link" className="glass-btn inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-muted-foreground transition hover:text-accent-ivory sm:w-auto sm:px-3">
              {shared ? <Check size={15} className="text-accent-emerald" /> : <Link2 size={15} />}<span className="hidden sm:inline">{shared ? "Copied" : "Copy link"}</span>
            </button>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[1800px] flex-1 flex-col">
          <div className="grid grid-cols-4 gap-2 border-b border-white/5 bg-charcoal-800 p-2 lg:hidden">
            <button type="button" onClick={() => setMobilePanel((value) => value === "settings" ? null : "settings")} aria-expanded={mobilePanel === "settings"} className="glass-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg text-[11px] font-medium text-accent-ivory transition">
              <SlidersHorizontal size={14} /> Settings <ChevronDown size={12} className={mobilePanel === "settings" ? "rotate-180 transition" : "transition"} />
            </button>
            <button type="button" onClick={() => setMobilePanel((value) => value === "exports" ? null : "exports")} aria-expanded={mobilePanel === "exports"} className="glass-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg text-[11px] font-medium text-accent-ivory transition">
              <Download size={14} /> Exports <ChevronDown size={12} className={mobilePanel === "exports" ? "rotate-180 transition" : "transition"} />
            </button>
            <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl/⌘ Z)" className="glass-btn inline-flex min-h-10 items-center justify-center gap-1 rounded-lg text-[11px] font-medium text-accent-ivory transition disabled:cursor-not-allowed disabled:opacity-40"><Undo2 size={14} /> Undo</button>
            <button type="button" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl/⌘ Shift Z)" className="glass-btn inline-flex min-h-10 items-center justify-center gap-1 rounded-lg text-[11px] font-medium text-accent-ivory transition disabled:cursor-not-allowed disabled:opacity-40"><Redo2 size={14} /> Redo</button>
          </div>

          {mobilePanel && (
            <div className="max-h-[56vh] overflow-y-auto border-b border-white/5 p-3 lg:hidden">
              {mobilePanel === "settings" ? (
                <div className="space-y-2.5">
                  {sourceControls}
                  {formControls}
                  <ControlPanel settings={project.settings} onChange={handleSettingsChange} />
                </div>
              ) : (
                <ExportPanel image={project.image} fileName={project.fileName} rendered={rendered} settings={project.settings} />
              )}
            </div>
          )}

          <div className="grid flex-1 grid-cols-1 lg:min-h-[calc(100dvh-120px)] lg:grid-cols-[360px_minmax(0,1fr)]">
            <aside className="hidden min-h-0 overflow-y-auto border-r border-white/5 p-3 lg:block">
              <div className="space-y-2.5">
                {sourceControls}
                <ControlPanel settings={project.settings} onChange={handleSettingsChange} />
                {formControls}
                <ExportPanel image={project.image} fileName={project.fileName} rendered={rendered} settings={project.settings} />
              </div>
            </aside>

            <EditorCanvas
              image={project.image}
              source={source}
              form={form}
              settings={project.settings}
              rendered={rendered}
              comparison={comparison}
              onImageUpload={handleImageUpload}
              onProcessed={handleProcessed}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-white/5 px-4 py-3 text-[11px] text-muted-foreground sm:px-6">
            <span>Runs locally in your browser. Images are not uploaded.</span>
            <div className="hidden flex-1 flex-wrap items-center justify-center gap-2 lg:flex">
              <span className="glass-chip">Undo <kbd>Ctrl/⌘ Z</kbd></span>
              <span className="glass-chip">Redo <kbd>Ctrl/⌘ Shift Z</kbd></span>
              <span className="glass-chip">Export <span className="glass-chip-hint">choose a format</span></span>
            </div>
            <button type="button" onClick={openImagePicker} className="glass-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-accent-ivory">
              <Upload size={13} /> Replace image
            </button>
          </div>
        </div>

        {notice && (
          <div role="status" className="fixed bottom-5 left-1/2 z-[60] flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-xl border border-white/10 bg-charcoal-800 px-4 py-3 text-sm text-accent-ivory shadow-soft">
            <FilePlus2 size={15} className="shrink-0 text-accent-cyan" />
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice("")} aria-label="Dismiss message" className="ml-2 text-muted-foreground hover:text-accent-ivory">×</button>
          </div>
        )}
      </main>
    </div>
  );
}
