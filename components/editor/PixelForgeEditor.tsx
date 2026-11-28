"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  FilePlus2,
  FolderOpen,
  GitCompareArrows,
  Redo2,
  Save,
  Share2,
  SlidersHorizontal,
  Undo2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import ControlPanel from "@/components/editor/ControlPanel";
import EditorCanvas from "@/components/editor/EditorCanvas";
import ExportPanel from "@/components/editor/ExportPanel";
import { DEFAULT_SETTINGS, type PixelRender, type PixelSettings } from "@/lib/pixel-art";

interface EditorProject {
  image: HTMLImageElement | null;
  imageData: string | null;
  fileName: string;
  settings: PixelSettings;
}

type MobilePanel = "settings" | "exports" | null;

const initialProject: EditorProject = {
  image: null,
  imageData: null,
  fileName: "",
  settings: DEFAULT_SETTINGS,
};

function downloadJson(data: unknown, fileName: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function PixelForgeEditor() {
  const [project, setProject] = useState<EditorProject>(initialProject);
  const projectRef = useRef(project);
  const undoStack = useRef<EditorProject[]>([]);
  const redoStack = useRef<EditorProject[]>([]);
  const lastEditAt = useRef(0);
  const settingsCommitTimer = useRef<number | null>(null);
  const lastSettingsCommitAt = useRef(0);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const [rendered, setRendered] = useState<PixelRender | null>(null);
  const [comparison, setComparison] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);
  const [notice, setNotice] = useState("");
  const [shared, setShared] = useState(false);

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

  const handleImageUpload = useCallback((image: HTMLImageElement, fileName: string, dataUrl: string) => {
    clearPendingSettingsCommit();
    setComparison(false);
    setRendered(null);
    commit({
      ...projectRef.current,
      image,
      imageData: dataUrl,
      fileName: fileName || "pixel-art-image",
    }, true);
  }, [commit, clearPendingSettingsCommit]);

  const handleProcessed = useCallback((result: PixelRender | null) => {
    setRendered(result);
  }, []);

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

  const handleSaveProject = () => {
    if (!project.imageData) {
      setNotice("Choose an image before saving a project.");
      return;
    }
    const payload = {
      format: "pixelforge-project",
      version: 1,
      fileName: project.fileName,
      settings: project.settings,
      imageData: project.imageData,
    };
    const base = project.fileName.replace(/\.[^.]+$/, "").replace(/[^a-z0-9-_]+/gi, "-") || "pixel-art";
    downloadJson(payload, `${base}.pixelforge.json`);
    setNotice("Project saved as a local .pixelforge.json file.");
  };

  const handleOpenProject = (file?: File) => {
    if (!file) return;
    if (file.size > 30 * 1024 * 1024) {
      setNotice("That project file is larger than 30 MB.");
      return;
    }
    void file.text().then((text) => {
      const parsed = JSON.parse(text) as {
        format?: string;
        fileName?: string;
        settings?: Partial<PixelSettings>;
        imageData?: string;
      };
      if (parsed.format !== "pixelforge-project" || typeof parsed.imageData !== "string" || !parsed.imageData.startsWith("data:image/")) {
        throw new Error("This file is not a valid PixelForge project.");
      }
      const img = new window.Image();
      img.onerror = () => setNotice("The project image could not be decoded.");
      img.onload = () => {
        if (img.naturalWidth * img.naturalHeight > 40_000_000) {
          setNotice("This project image exceeds the 40-megapixel safety limit.");
          return;
        }
        const rawDither = parsed.settings?.dithering as unknown;
        const validSettings: PixelSettings = {
          pixelSize: Math.max(2, Math.min(48, Number(parsed.settings?.pixelSize) || DEFAULT_SETTINGS.pixelSize)),
          colorCount: Math.max(2, Math.min(32, Number(parsed.settings?.colorCount) || DEFAULT_SETTINGS.colorCount)),
          palette: ["Original", "Game Boy", "SNES-inspired", "Cyberpunk", "Warm", "Pastel"].includes(String(parsed.settings?.palette))
            ? parsed.settings?.palette as PixelSettings["palette"]
            : DEFAULT_SETTINGS.palette,
          dithering: rawDither === "off" || rawDither === "floyd-steinberg" || rawDither === "bayer"
            ? rawDither
            : rawDither === true ? "floyd-steinberg"
            : rawDither === false ? "off"
            : DEFAULT_SETTINGS.dithering,
        };
        setRendered(null);
        setComparison(false);
        commit({
          image: img,
          imageData: parsed.imageData as string,
          fileName: parsed.fileName || "restored-project-image",
          settings: validSettings,
        }, true);
        setNotice("PixelForge project opened.");
      };
      img.src = parsed.imageData;
    }).catch((caught: unknown) => {
      setNotice(caught instanceof Error ? caught.message : "Could not open this project file.");
    });
  };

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
              <button type="button" onClick={undo} disabled={!canUndo} title="Undo · Ctrl/⌘ Z" aria-label="Undo" className="toolbar-icon"><Undo2 size={17} /></button>
              <button type="button" onClick={redo} disabled={!canRedo} title="Redo · Ctrl/⌘ Shift Z" aria-label="Redo" className="toolbar-icon"><Redo2 size={17} /></button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setComparison((value) => !value)}
              disabled={!project.image}
              aria-pressed={comparison}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition sm:px-3 ${comparison ? "border-accent-cyan/40 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 bg-charcoal-800 text-muted-foreground hover:text-accent-ivory"} disabled:cursor-not-allowed disabled:opacity-40`}
            ><GitCompareArrows size={15} /><span className="hidden sm:inline">Compare</span></button>
            <button type="button" onClick={shareEditor} aria-label="Share editor" title="Share editor" className="toolbar-action inline-flex h-9 w-9 justify-center px-0 sm:h-auto sm:w-auto sm:justify-start sm:px-3">
              {shared ? <Check size={15} className="text-accent-emerald" /> : <Share2 size={15} />}<span className="hidden sm:inline">{shared ? "Copied" : "Share"}</span>
            </button>
            <button type="button" onClick={() => projectInputRef.current?.click()} aria-label="Open a saved PixelForge project" title="Open project" className="toolbar-action inline-flex h-9 w-9 justify-center px-0 md:h-auto md:w-auto md:justify-start md:px-3">
              <FolderOpen size={15} /><span className="hidden md:inline">Open project</span>
            </button>
            <button type="button" onClick={handleSaveProject} disabled={!project.image} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-accent-cyan px-3 text-xs font-semibold text-charcoal-900 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3.5">
              <Save size={15} /><span className="hidden sm:inline">Save project</span><span className="sm:hidden">Save</span>
            </button>
            <input
              ref={projectInputRef}
              type="file"
              accept=".pixelforge.json,application/json"
              className="sr-only"
              onChange={(event) => { handleOpenProject(event.target.files?.[0]); event.target.value = ""; }}
            />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[1800px] flex-1 flex-col">
          <div className="grid grid-cols-4 gap-2 border-b border-white/5 bg-charcoal-800 p-2 lg:hidden">
            <button type="button" onClick={() => setMobilePanel((value) => value === "settings" ? null : "settings")} aria-expanded={mobilePanel === "settings"} className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border text-[11px] font-medium transition ${mobilePanel === "settings" ? "border-accent-cyan/50 bg-accent-cyan/10 text-accent-cyan" : "border-white/5 bg-charcoal-900 text-accent-ivory"}`}>
              <SlidersHorizontal size={14} /> Settings <ChevronDown size={12} className={mobilePanel === "settings" ? "rotate-180 transition" : "transition"} />
            </button>
            <button type="button" onClick={() => setMobilePanel((value) => value === "exports" ? null : "exports")} aria-expanded={mobilePanel === "exports"} className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border text-[11px] font-medium transition ${mobilePanel === "exports" ? "border-accent-emerald/50 bg-accent-emerald/10 text-accent-emerald" : "border-white/5 bg-charcoal-900 text-accent-ivory"}`}>
              <Download size={14} /> Exports <ChevronDown size={12} className={mobilePanel === "exports" ? "rotate-180 transition" : "transition"} />
            </button>
            <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo · Ctrl/⌘ Z" className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-white/5 bg-charcoal-900 text-[11px] font-medium text-accent-ivory disabled:opacity-40"><Undo2 size={14} /> Undo</button>
            <button type="button" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo · Ctrl/⌘ Shift Z" className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-white/5 bg-charcoal-900 text-[11px] font-medium text-accent-ivory disabled:opacity-40"><Redo2 size={14} /> Redo</button>
          </div>

          {mobilePanel && (
            <div className="max-h-[56vh] overflow-y-auto border-b border-white/5 lg:hidden">
              {mobilePanel === "settings"
                ? <ControlPanel settings={project.settings} onChange={handleSettingsChange} />
                : <ExportPanel image={project.image} fileName={project.fileName} rendered={rendered} settings={project.settings} />}
            </div>
          )}

          <div className="grid flex-1 grid-cols-1 lg:min-h-[calc(100dvh-120px)] lg:grid-cols-[260px_minmax(0,1fr)_290px]">
            <aside className="hidden min-h-0 overflow-y-auto border-r border-white/5 lg:block">
              <ControlPanel settings={project.settings} onChange={handleSettingsChange} />
            </aside>

            <EditorCanvas
              image={project.image}
              settings={project.settings}
              rendered={rendered}
              comparison={comparison}
              onImageUpload={handleImageUpload}
              onProcessed={handleProcessed}
            />

            <aside className="hidden min-h-0 overflow-y-auto border-l border-white/5 lg:block">
              <ExportPanel image={project.image} fileName={project.fileName} rendered={rendered} settings={project.settings} />
            </aside>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-white/5 px-4 py-3 text-[11px] text-muted-foreground sm:px-6">
            <span>Runs locally in your browser · images are not uploaded</span>
            <div className="hidden items-center gap-4 sm:flex"><span>Undo: Ctrl/⌘ Z</span><span>Redo: Ctrl/⌘ Shift Z</span><span>Export: choose a format</span></div>
            <button type="button" onClick={openImagePicker} className="inline-flex items-center gap-1.5 font-medium text-accent-cyan hover:underline"><Upload size={13} /> Replace image</button>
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
