"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  FilePlus2,
  FolderOpen,
  GitCompareArrows,
  Link2,
  SlidersHorizontal,
  Save,
  Upload,
} from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import AdSlot from "@/components/ads/AdSlot";
import { trackEvent } from "@/lib/analytics";
import { countUsage } from "@/lib/usage-counter";
import ControlPanel from "@/components/editor/ControlPanel";
import EditorCanvas from "@/components/editor/EditorCanvas";
import ExportPanel from "@/components/editor/ExportPanel";
import { DEFAULT_SETTINGS, PALETTE_NAMES, type PixelRender, type PixelSettings } from "@/lib/pixel-art";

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

function downloadJson(data: unknown, fileName: string) {
  const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Each replaced image in history retains its decoded bitmap and its data URL,
// so keep undo snapshots for the most recent images only. Settings-only
// snapshots of those images stay unlimited within the overall 30-entry cap.
const MAX_HISTORY_IMAGES = 8;

function boundImageHistory(entries: EditorProject[]): EditorProject[] {
  const seen = new Set<string | null>();
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const key = entries[index].imageData;
    if (!seen.has(key)) {
      if (seen.size >= MAX_HISTORY_IMAGES) return entries.slice(index + 1);
      seen.add(key);
    }
  }
  return entries;
}

export default function PixelForgeEditor() {
  const [project, setProject] = useState<EditorProject>(initialProject);
  const projectRef = useRef(project);
  const undoStack = useRef<EditorProject[]>([]);
  const redoStack = useRef<EditorProject[]>([]);
  const lastEditAt = useRef(0);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const settingsCommitTimer = useRef<number | null>(null);
  const lastSettingsCommitAt = useRef(0);
  const [rendered, setRendered] = useState<PixelRender | null>(null);
  const [comparison, setComparison] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null);
  const [notice, setNotice] = useState("");
  const [shared, setShared] = useState(false);
  const [removeBg, setRemoveBg] = useState(false);
  // Start with the lightweight 2D editor; build the 3D scene only after users opt in.
  const [view3d, setView3d] = useState(false);
  const [form, setForm] = useState<"pixel" | "smooth">("smooth");
  const [keyed, setKeyed] = useState<HTMLCanvasElement | null>(null);

  const commit = useCallback((next: EditorProject, forceHistory = false) => {
    const previous = projectRef.current;
    const now = Date.now();
    const isNewImage = previous.imageData !== next.imageData;
    if (forceHistory || isNewImage || now - lastEditAt.current > 650) {
      undoStack.current = boundImageHistory([...undoStack.current.slice(-29), previous]);
    }
    lastEditAt.current = now;
    redoStack.current = [];
    projectRef.current = next;
    setProject(next);
  }, []);

  const imageLongSide = useMemo(() => {
    const image = project.image;
    if (!image) return 0;
    return Math.max(
      ("naturalWidth" in image && image.naturalWidth) || image.width,
      ("naturalHeight" in image && image.naturalHeight) || image.height,
    );
  }, [project.image]);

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
    redoStack.current = boundImageHistory([...redoStack.current, projectRef.current]);
    projectRef.current = previous;
    setProject(previous);
    setRendered(null);
    lastEditAt.current = 0;
  }, [clearPendingSettingsCommit]);

  const redo = useCallback(() => {
    clearPendingSettingsCommit();
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current = boundImageHistory([...undoStack.current, projectRef.current]);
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

  const firstConversion = useRef(true);

  const handleImageUpload = useCallback((image: HTMLImageElement, fileName: string, dataUrl: string, fileSize: number) => {
    firstConversion.current = true;
    trackEvent("image_uploaded");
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
    if (result && firstConversion.current) {
      firstConversion.current = false;
      trackEvent("conversion_completed");
      countUsage("pixel_art");
    }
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
      // The cutout engine is sizable; fetch it only when the beta feature runs.
      void import("@/lib/background")
        .then(({ keyOutBackground }) => {
          if (cancelled) return;
          try {
            setKeyed(keyOutBackground(project.image!));
          } catch {
            setKeyed(null);
          }
        })
        .catch(() => {
          if (!cancelled) setKeyed(null);
        });
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [project.image, removeBg]);

  const source = removeBg && keyed ? keyed : project.image;
  // The thumbnail shows the cutout while background removal is on, so the
  // result is visible the moment it exists.
  const keyedUrl = useMemo(() => (keyed ? keyed.toDataURL("image/png") : null), [keyed]);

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
    if (!project.imageData) return;
    const base = project.fileName.replace(/\.[^.]+$/, "").replace(/[^a-z0-9-_]+/gi, "-") || "pixel-art";
    downloadJson({
      format: "pixelforge-project",
      version: 1,
      fileName: project.fileName,
      settings: project.settings,
      imageData: project.imageData,
    }, `${base}.pixelforge.json`);
    setNotice("Project saved as a local .pixelforge.json file.");
  };

  const handleOpenProject = async (file?: File) => {
    if (!file) return;
    if (file.size > 30 * 1024 * 1024) {
      setNotice("That project file is larger than 30 MB.");
      return;
    }
    try {
      const parsed = JSON.parse(await file.text()) as {
        format?: unknown;
        version?: unknown;
        fileName?: unknown;
        settings?: Partial<PixelSettings>;
        imageData?: unknown;
      };
      if (parsed.format !== "pixelforge-project" || parsed.version !== 1 || typeof parsed.imageData !== "string" || !/^data:image\/[a-z0-9.+-]+;base64,/i.test(parsed.imageData)) {
        throw new Error("This is not a supported Pixel Art Maker project file.");
      }
      const imageData = parsed.imageData;
      const image = new Image();
      image.onerror = () => setNotice("The project image could not be decoded.");
      image.onload = () => {
        if (image.naturalWidth * image.naturalHeight > 40_000_000) {
          setNotice("This project image exceeds the 40-megapixel safety limit.");
          return;
        }
        const settings = parsed.settings ?? {};
        const numericSetting = (value: unknown, fallback: number, min: number, max: number) => {
          const number = Number(value);
          return Number.isFinite(number) ? Math.max(min, Math.min(max, Math.round(number))) : fallback;
        };
        const restoredSettings: PixelSettings = {
          pixelSize: numericSetting(settings.pixelSize, DEFAULT_SETTINGS.pixelSize, 2, 48),
          colorCount: numericSetting(settings.colorCount, DEFAULT_SETTINGS.colorCount, 2, 32),
          palette: PALETTE_NAMES.includes(settings.palette as PixelSettings["palette"]) ? settings.palette as PixelSettings["palette"] : DEFAULT_SETTINGS.palette,
          dithering: ["off", "floyd-steinberg", "bayer"].includes(String(settings.dithering)) ? settings.dithering as PixelSettings["dithering"] : DEFAULT_SETTINGS.dithering,
        };
        setRendered(null);
        setComparison(false);
        setView3d(false);
        setRemoveBg(false);
        setKeyed(null);
        commit({
          image,
          imageData,
          fileName: typeof parsed.fileName === "string" ? parsed.fileName.slice(0, 255) : "restored-project-image",
          fileSize: Math.floor(imageData.length * 0.75),
          settings: restoredSettings,
        }, true);
        setNotice("Pixel Art Maker project opened.");
      };
      image.src = imageData;
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "Could not open this project file.");
    }
  };

  const shareEditor = async () => {
    const url = `${window.location.origin}/dashboard`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Pixel Art Maker", text: "Try this free pixel art editor.", url });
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
    <section className="pf-panel rounded-2xl border border-white/10 bg-charcoal-800 p-4">
      <div className="flex items-center gap-3">
        <div className="checkerboard h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-white/10">
          {project.imageData ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={keyedUrl ?? project.imageData} alt="" className="h-full w-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-accent-ivory">{project.fileName || "No image"}</p>
          <p className="text-[11px] leading-snug text-muted-foreground">
            {project.image ? `${project.image.naturalWidth} × ${project.image.naturalHeight}${project.fileSize ? ` · ${formatBytes(project.fileSize)}` : ""}` : "Drop an image to start"}
          </p>
        </div>

      </div>
      <button type="button" onClick={() => setRemoveBg((value) => !value)} aria-pressed={removeBg} disabled={!project.image} className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl border border-white/5 bg-charcoal-900 px-3 py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-40">
        <span>
          <strong className="flex items-center gap-1.5 text-xs font-semibold text-accent-ivory">Remove background <span className="rounded-md border border-accent-cyan/30 bg-accent-cyan/10 px-1.5 py-0.5 font-pixel text-[9px] tracking-wide text-accent-cyan">BETA</span></strong>
          <small className="block text-[11px] text-muted-foreground">Removes the background behind your subject</small>
        </span>
        <span className={`pf-switch ${removeBg ? "pf-switch-on" : ""}`} aria-hidden="true"><span className="pf-switch-knob" /></span>
      </button>
    </section>
  );

  return (
    <div className="min-h-screen bg-charcoal-900 text-accent-ivory">
      <Navbar />
      <main className="flex min-h-screen flex-col pt-16">
        <div className="sticky top-16 z-30 flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-white/5 bg-charcoal-900/95 px-4 py-2 backdrop-blur sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-1 items-center gap-2 lg:flex-none">
            <Link href="/" aria-label="Back to home" className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-charcoal-700 hover:text-accent-ivory sm:flex">
              <ArrowLeft size={17} />
            </Link>
            {project.image ? (
              <button
                type="button"
                onClick={openImagePicker}
                title="Choose a different image"
                className="flex min-h-10 min-w-0 items-center gap-2 rounded-lg border border-white/5 bg-charcoal-800 px-3 text-xs text-muted-foreground transition hover:bg-charcoal-700 hover:text-accent-ivory focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-cyan/60"
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent-emerald" />
                <span className="max-w-[140px] truncate sm:max-w-[200px] lg:max-w-[240px]">{project.fileName}</span>
              </button>
            ) : (
              <div className="flex min-h-10 min-w-0 items-center gap-2 rounded-lg border border-white/5 bg-charcoal-800 px-3 text-xs text-muted-foreground">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground" />
                <span className="max-w-[140px] truncate sm:max-w-[200px] lg:max-w-[240px]">No image</span>
              </div>
            )}
          </div>

          {project.image ? (
            <div className="order-3 flex w-full flex-wrap items-center justify-center gap-1 rounded-xl border border-white/10 bg-charcoal-800/80 p-1 lg:order-none lg:w-fit">
              <button type="button" onClick={() => setView3d(false)} aria-pressed={!view3d} className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-medium transition active:scale-[0.98] ${!view3d ? "bg-accent-cyan/15 text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"}`}>Pixels</button>
              <button type="button" onClick={() => setView3d(true)} aria-pressed={view3d} disabled={!rendered} className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-medium transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${view3d ? "bg-accent-cyan/15 text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"}`}>3D</button>
              <span className="mx-0.5 h-5 w-px bg-white/10" />
              <button type="button" onClick={() => setForm("pixel")} aria-pressed={form === "pixel"} className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-medium transition active:scale-[0.98] ${form === "pixel" ? "bg-accent-cyan/15 text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"}`}>Pixel blocks</button>
              <button type="button" onClick={() => setForm("smooth")} aria-pressed={form === "smooth"} className={`min-h-8 rounded-lg px-2.5 py-1 text-xs font-medium transition active:scale-[0.98] ${form === "smooth" ? "bg-accent-cyan/15 text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"}`}>Smooth solid</button>
            </div>
          ) : null}

          {project.image ? (
            <div className="order-2 flex w-fit items-center justify-end gap-1 rounded-xl border border-white/10 bg-charcoal-800/80 p-1 lg:order-3 lg:justify-self-end">
              <button
                type="button"
                onClick={openImagePicker}
                title="Replace image"
                aria-label="Replace image"
                className="glass-btn inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition hover:text-accent-ivory"
              ><Upload size={15} /><span className="hidden md:inline lg:hidden xl:inline">Replace</span></button>
              <span className="mx-0.5 h-5 w-px bg-white/10" />
              <button
                type="button"
                onClick={() => setComparison((value) => !value)}
                aria-pressed={comparison}
                aria-label="Compare original and pixel art"
                className={`glass-btn inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition ${comparison ? "bg-accent-cyan/10 text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"}`}
              ><GitCompareArrows size={15} /><span className="hidden md:inline lg:hidden xl:inline">Compare</span></button>
              <span className="mx-0.5 h-5 w-px bg-white/10" />
              <button type="button" onClick={shareEditor} title="Copy link" aria-label={shared ? "Link copied" : "Copy link"} className="glass-btn inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition hover:text-accent-ivory">
                {shared ? <Check size={15} className="text-accent-emerald" /> : <Link2 size={15} />}<span className="hidden md:inline lg:hidden xl:inline">{shared ? "Copied" : "Copy link"}</span>
              </button>
            </div>
          ) : null}
          <div className="order-4 flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-charcoal-800/80 p-1 lg:order-3 lg:justify-self-end">
            <button type="button" onClick={() => projectInputRef.current?.click()} aria-label="Open a saved Pixel Art Maker project" title="Open project" className="glass-btn inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:text-accent-ivory sm:w-auto sm:px-3">
              <FolderOpen size={16} /><span className="hidden sm:inline sm:ml-1.5">Open project</span>
            </button>
            <button type="button" onClick={handleSaveProject} disabled={!project.image} aria-label="Save project" title="Save project" className="inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg bg-accent-cyan px-3 text-xs font-semibold text-charcoal-900 disabled:cursor-not-allowed disabled:opacity-40">
              <Save size={16} /><span className="hidden sm:inline">Save project</span>
            </button>
            <input ref={projectInputRef} type="file" accept=".pixelforge.json,application/json" className="sr-only" aria-label="Choose saved Pixel Art Maker project" onChange={(event) => { void handleOpenProject(event.target.files?.[0]); event.target.value = ""; }} />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[1800px] flex-1 flex-col">
          {project.image && <div className="grid grid-cols-2 gap-2 border-b border-white/5 bg-charcoal-800 p-2 lg:hidden">
            <button type="button" onClick={() => setMobilePanel((value) => value === "settings" ? null : "settings")} aria-expanded={mobilePanel === "settings"} className="glass-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-accent-ivory transition active:scale-[0.98]">
              <SlidersHorizontal size={14} /> Settings <ChevronDown size={12} className={mobilePanel === "settings" ? "rotate-180 transition" : "transition"} />
            </button>
            <button type="button" onClick={() => setMobilePanel((value) => value === "exports" ? null : "exports")} aria-expanded={mobilePanel === "exports"} className="glass-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-accent-ivory transition active:scale-[0.98]">
              <Download size={14} /> Exports <ChevronDown size={12} className={mobilePanel === "exports" ? "rotate-180 transition" : "transition"} />
            </button>
          </div>}

          {mobilePanel && (
            <div className="max-h-[56vh] overflow-y-auto border-b border-white/5 p-4 lg:hidden">
              {mobilePanel === "settings" ? (
                <div className="space-y-3">
                  {sourceControls}
                  <ControlPanel settings={project.settings} onChange={handleSettingsChange} imageLongSide={imageLongSide} />
                </div>
              ) : (
                <ExportPanel image={project.image} fileName={project.fileName} rendered={rendered} settings={project.settings} onOpen3d={() => { setView3d(true); setMobilePanel(null); }} />
              )}
            </div>
          )}

          <div className={`grid flex-1 grid-cols-1 lg:min-h-[calc(100dvh-164px)] ${project.image ? "lg:grid-cols-[340px_minmax(0,1fr)_310px]" : "lg:grid-cols-1"}`}>
            {project.image && <aside className="hidden min-h-0 overflow-y-auto border-r border-white/5 p-4 lg:block">
              <div className="space-y-3">
                <ControlPanel settings={project.settings} onChange={handleSettingsChange} imageLongSide={imageLongSide} />
              </div>
            </aside>}

            <EditorCanvas
              image={project.image}
              source={source}
              form={form}
              settings={project.settings}
              rendered={rendered}
              comparison={comparison}
              onImageUpload={handleImageUpload}
              onProcessed={handleProcessed}
              onFormChange={setForm}
              view3d={view3d}
              onView3dChange={setView3d}
              onUndo={undo}
              onRedo={redo}
              canUndo={canUndo}
              canRedo={canRedo}
            />

            {project.image && <aside className="hidden min-h-0 overflow-y-auto border-l border-white/5 p-4 lg:block">
              <div className="space-y-3">
                {sourceControls}
                <ExportPanel image={project.image} fileName={project.fileName} rendered={rendered} settings={project.settings} onOpen3d={() => { setView3d(true); setMobilePanel(null); }} />
              </div>
            </aside>}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-white/5 px-4 py-3 text-[11px] text-muted-foreground sm:px-6">
            <span>Runs locally in your browser. Images are not uploaded.</span>
          </div>
        </div>

        <AdSlot placement="studio.after-workspace" />

        {notice && (
          <div role="status" className="pf-toast-in fixed bottom-5 left-1/2 z-[60] flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-xl border border-white/10 bg-charcoal-800 px-4 py-3 text-sm text-accent-ivory shadow-soft">
            <FilePlus2 size={15} className="shrink-0 text-accent-cyan" />
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice("")} aria-label="Dismiss message" className="ml-2 text-muted-foreground hover:text-accent-ivory">×</button>
          </div>
        )}
      </main>
    </div>
  );
}
