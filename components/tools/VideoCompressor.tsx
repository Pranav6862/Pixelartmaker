"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CheckCircle2, ChevronDown, Download, Film, LoaderCircle, Square } from "lucide-react";
import ImageFilePicker from "@/components/tools/ImageFilePicker";
import { compressWithFfmpeg, ffmpegLoaded, loadFfmpeg, probeVideoWithFfmpeg, terminateFfmpeg } from "@/lib/video-ffmpeg";

type VideoMeta = { name: string; width: number; height: number; duration: number; size: number };
type Format = "auto" | "mp4" | "webm";

const MAX_MB = 200;
const ACCEPT = "video/mp4,video/webm,video/quicktime,.mp4,.m4v,.mov,.webm,.ogv";
// Some systems (notably Windows Chrome) hand over .mov files with an empty
// MIME type, so fall back to the file extension when checking the pick.
const VIDEO_EXTENSIONS = /\.(mp4|m4v|mov|webm|ogv|ogg|avi|mkv|3gp)$/i;
const TARGET_PRESETS_MB = [16, 25, 50, 100];
const SCALES: { value: string; label: string }[] = [
  { value: "100", label: "100%" },
  { value: "75", label: "75%" },
  { value: "50", label: "50%" },
  { value: "25", label: "25%" },
];
const FPS_OPTIONS: { value: string; label: string }[] = [
  { value: "source", label: "Keep" },
  { value: "30", label: "30" },
  { value: "24", label: "24" },
  { value: "15", label: "15" },
];
const AUDIO_BITRATES = [128, 96, 64];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatTime(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function even(n: number) {
  return Math.max(2, Math.round(n / 2) * 2);
}

function pickMimeType(format: Format): string | null {
  const mp4 = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4"];
  const webm = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  const list = format === "mp4" ? mp4 : format === "webm" ? webm : [...mp4, ...webm];
  if (typeof MediaRecorder === "undefined") return null;
  return list.find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
}

export default function VideoCompressor({ headingLevel = "h1", layout = "full" }: { headingLevel?: "h1" | "h2"; layout?: "full" | "panel" } = {}) {
  const [meta, setMeta] = useState<VideoMeta | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [targetMB, setTargetMB] = useState("");
  const [quality, setQuality] = useState(65);
  const [scale, setScale] = useState("100");
  const [fps, setFps] = useState("source");
  const [format, setFormat] = useState<Format>("auto");
  const [keepAudio, setKeepAudio] = useState(true);
  const [audioKbps, setAudioKbps] = useState(128);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ url: string; size: number; mime: string } | null>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  // Set when the browser cannot decode the picked file but ffmpeg still can
  // (e.g. iPhone HEVC .mov in Chrome) — powers the advanced compression path.
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [advancedMode, setAdvancedMode] = useState(false);
  const [engineLoading, setEngineLoading] = useState(false);
  const [offerAdvanced, setOfferAdvanced] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [bitrateMode, setBitrateMode] = useState(false);
  const [customKbps, setCustomKbps] = useState("");
  const cancelRef = useRef(false);
  // The live compression run, so Cancel can genuinely stop playback + recording.
  const runRef = useRef<{ video: HTMLVideoElement; recorder: MediaRecorder; stopDrawing: () => void; finish: () => void } | null>(null);
  // Visible host in the preview panel where the processing video is rendered
  // (a display:none video never presents frames, which blanks the capture).
  const processingHostRef = useRef<HTMLDivElement | null>(null);

  const mp4Supported = typeof MediaRecorder !== "undefined" && pickMimeType("mp4") !== null;
  const webmSupported = typeof MediaRecorder !== "undefined" && pickMimeType("webm") !== null;

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (result) URL.revokeObjectURL(result.url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearResult = () => {
    if (result) URL.revokeObjectURL(result.url);
    setResult(null);
    setProgress(0);
  };

  const handleFile = (file: File) => {
    if (!/^video\//.test(file.type) && !VIDEO_EXTENSIONS.test(file.name)) {
      setNotice("Choose an MP4, WebM or MOV video.");
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setNotice(`That file is over ${MAX_MB} MB. Choose a smaller video.`);
      return;
    }
    setSourceFile(file);
    setPendingFile(null);
    setAdvancedMode(false);
    setOfferAdvanced(false);
    const url = URL.createObjectURL(file);
    const probe = document.createElement("video");
    probe.preload = "auto";
    probe.muted = true;
    let settled = false;
    const isMov = /\.mov$/i.test(file.name) || file.type === "video/quicktime";
    const decodeMessage = isMov
      ? "Your browser can't play this .mov (usually HEVC). Use advanced compression below."
      : "Your browser can't play this video. Use advanced compression below.";
    const fail = (message: string) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      setObjectUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return null;
      });
      setMeta(null);
      clearResult();
      setPendingFile(file);
      setNotice(message);
    };
    // Wait for the first decoded frame (readyState 2), not just metadata: some
    // files announce dimensions but their codec never decodes in this browser.
    const timer = window.setTimeout(() => {
      if (!settled && probe.readyState < 2) fail(decodeMessage);
    }, 6000);
    const succeed = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      setObjectUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return url;
      });
      setMeta({ name: file.name, width: probe.videoWidth, height: probe.videoHeight, duration: probe.duration, size: file.size });
      setNotice("");
      setPendingFile(null);
      setAdvancedMode(false);
      clearResult();
    };
    probe.onloadeddata = succeed;
    probe.onloadedmetadata = () => {
      if (probe.readyState >= 2) succeed();
    };
    probe.onerror = () => {
      window.clearTimeout(timer);
      fail(decodeMessage);
    };
    probe.src = url;
  };

  const clearVideo = () => {
    cancelRef.current = true;
    const run = runRef.current;
    if (run) {
      run.video.pause();
      run.stopDrawing();
      if (run.recorder.state !== "inactive") run.recorder.stop();
      run.finish();
    }
    terminateFfmpeg();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    setObjectUrl(null);
    setMeta(null);
    setSourceFile(null);
    setPendingFile(null);
    setAdvancedMode(false);
    setOfferAdvanced(false);
    clearResult();
    setNotice("");
    setBusy(false);
    setProgress(0);
  };

  /** Loads the in-browser ffmpeg engine and probes the pending file with it. */
  const enableAdvanced = async () => {
    const file = pendingFile ?? sourceFile;
    if (!file || engineLoading) return;
    setEngineLoading(true);
    setNotice("");
    try {
      const info = await probeVideoWithFfmpeg(file);
      if (!info) throw new Error("probe failed");
      setMeta({ name: file.name, width: info.width, height: info.height, duration: info.duration, size: file.size });
      setSourceFile(file);
      setPendingFile(null);
      setAdvancedMode(true);
    } catch {
      setNotice("The advanced engine could not read this file either. It may be damaged or not a video.");
    } finally {
      setEngineLoading(false);
    }
  };

  const targetBytes = targetMB.trim() ? Number(targetMB) * 1024 * 1024 : 0;
  const scaleRatio = Number(scale) / 100;
  const outWidth = meta ? even(meta.width * scaleRatio) : 0;
  const outHeight = meta ? even(meta.height * scaleRatio) : 0;
  const effectiveFps = fps === "source" ? 30 : Number(fps); // used for bitrate math only
  const audioBps = keepAudio ? audioKbps * 1000 : 0;
  const customVideoBps = bitrateMode && customKbps.trim() ? Math.max(50_000, Math.min(50_000_000, Number(customKbps) * 1000)) : 0;
  const estimatedVideoBps = meta
    ? targetBytes > 0
      ? Math.max(150_000, (targetBytes * 8) / meta.duration - audioBps)
      : customVideoBps > 0
        ? customVideoBps
        : outWidth * outHeight * effectiveFps * (0.04 + (quality / 100) * 0.11)
    : 0;
  // Expected output size, shown live before compressing (same idea as the image compressor).
  const expectedBytes = meta && Number.isFinite(meta.duration) && meta.duration > 0 && estimatedVideoBps > 0
    ? ((estimatedVideoBps + audioBps) * meta.duration) / 8
    : 0;
  const expectedSavedPct = meta && expectedBytes > 0 ? Math.round((1 - expectedBytes / meta.size) * 100) : 0;
  const shownVideoKbps = estimatedVideoBps > 0 ? Math.round(estimatedVideoBps / 1000) : 0;

  const runAdvanced = async () => {
    if (!sourceFile || busy) return;
    setBusy(true);
    setNotice("");
    setOfferAdvanced(false);
    clearResult();
    cancelRef.current = false;
    setProgress(0);
    try {
      if (!ffmpegLoaded()) {
        setEngineLoading(true);
        try {
          await loadFfmpeg();
        } finally {
          setEngineLoading(false);
        }
      }
      const { blob } = await compressWithFfmpeg(
        sourceFile,
        {
          targetMB: targetMB.trim() ? Number(targetMB) : null,
          quality,
          videoKbps: customVideoBps > 0 ? customVideoBps / 1000 : null,
          scalePercent: Number(scale),
          fps: fps === "source" ? null : Number(fps),
          keepAudio,
          audioKbps,
        },
        (fraction) => setProgress(fraction),
      );
      if (cancelRef.current) return;
      const url = URL.createObjectURL(blob);
      setResult({ url, size: blob.size, mime: "video/mp4" });
      setProgress(1);
    } catch {
      if (!cancelRef.current) setNotice("Advanced compression failed for this file. It may be damaged or use an unsupported structure.");
    } finally {
      cancelRef.current = false;
      setBusy(false);
    }
  };

  const compress = (forceAdvanced = false) => {
    if (busy) return;
    if ((forceAdvanced || advancedMode) && sourceFile) {
      void runAdvanced();
      return;
    }
    if (!meta || !objectUrl || busy) return;
    const mimeType = pickMimeType(format);
    if (!mimeType) {
      setNotice("This browser can't record video in the selected format.");
      return;
    }
    cancelRef.current = false;
    setNotice("");
    clearResult();
    setProgress(0);

    // Everything up to video.play() must run SYNCHRONOUSLY inside the click
    // handler. Safari only allows playback and WebAudio capture created
    // directly from a user gesture — any await first and it rejects playback
    // or hangs forever on resume(). Chrome tolerates it; Safari never does.
    const host = processingHostRef.current;
    if (!host) {
      setNotice("The preview panel could not be shown. Try again.");
      return;
    }
    setBusy(true);

    const video = document.createElement("video");
    video.src = objectUrl;
    video.playsInline = true;
    video.preload = "auto";
    video.className = "max-h-[22rem] w-auto max-w-full rounded-xl border border-border";
    host.appendChild(video);

    let audioContext: AudioContext | null = null;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = outWidth;
      canvas.height = outHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is not available in this browser.");
      const canvasStream = canvas.captureStream(fps === "source" ? 30 : Number(fps));
      const tracks = [...canvasStream.getVideoTracks()];

      if (keepAudio) {
        // Created inside the gesture so Safari starts it in the running state.
        const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioContext = new AudioCtor();
        void audioContext.resume();
        const source = audioContext.createMediaElementSource(video);
        const destination = audioContext.createMediaStreamDestination();
        source.connect(destination);
        tracks.push(...destination.stream.getAudioTracks());
      } else {
        video.muted = true;
      }

      const stream = new MediaStream(tracks);
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: Math.round(estimatedVideoBps),
        audioBitsPerSecond: keepAudio ? audioKbps * 1000 : undefined,
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      const finished = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      let drawing = true;
      let frameHandle = 0;
      let lastProgress = -1;
      const draw = () => {
        if (!drawing) return;
        ctx.drawImage(video, 0, 0, outWidth, outHeight);
        const fraction = meta.duration > 0 ? Math.min(1, video.currentTime / meta.duration) : 0;
        if (fraction - lastProgress >= 0.005) {
          lastProgress = fraction;
          setProgress(fraction);
        }
        frameHandle = requestAnimationFrame(draw);
      };

      let endRun: () => void = () => {};
      const ended = new Promise<void>((resolve) => {
        endRun = resolve;
        video.onended = () => resolve();
      });
      runRef.current = {
        video,
        recorder,
        stopDrawing: () => { drawing = false; cancelAnimationFrame(frameHandle); },
        finish: endRun,
      };

      // Called in the gesture stack — no await before this line.
      const playPromise = video.play();

      void (async () => {
        try {
          try {
            await playPromise;
          } catch (playError) {
            if (playError instanceof DOMException && playError.name === "NotAllowedError") {
              throw new Error("autoplay");
            }
            throw playError;
          }
          recorder.start(500);
          draw();
          await ended;
          drawing = false;
          cancelAnimationFrame(frameHandle);
          if (recorder.state !== "inactive") recorder.stop();
          const blob = await finished;

          if (cancelRef.current) return;
          const url = URL.createObjectURL(blob);
          setResult({ url, size: blob.size, mime: mimeType });
          setProgress(1);
        } catch (error) {
          if (!cancelRef.current) {
            const message = error instanceof Error && error.message === "autoplay"
              ? "The browser blocked video playback. Press Compress video again to allow it."
              : "The video could not be compressed in this browser natively.";
            setNotice(message);
            if (sourceFile) setOfferAdvanced(true);
          }
        } finally {
          cancelRef.current = false;
          runRef.current = null;
          setBusy(false);
          video.onended = null;
          video.pause();
          video.remove();
          if (audioContext) void audioContext.close();
        }
      })();
    } catch {
      // Synchronous setup failed (canvas or recorder unavailable).
      cancelRef.current = false;
      runRef.current = null;
      setBusy(false);
      video.pause();
      video.remove();
      if (audioContext) void audioContext.close();
      setNotice("The video could not be compressed in this browser natively.");
      if (sourceFile) setOfferAdvanced(true);
    }
  };

  const cancel = () => {
    cancelRef.current = true;
    terminateFfmpeg();
    const run = runRef.current;
    if (run) {
      run.video.pause();
      run.stopDrawing();
      if (run.recorder.state !== "inactive") run.recorder.stop();
      run.finish();
    }
  };

  const download = () => {
    if (!result || !meta) return;
    const anchorEl = document.createElement("a");
    const base = meta.name.replace(/\.[^.]+$/, "");
    anchorEl.href = result.url;
    anchorEl.download = `${base}-compressed.${result.mime.includes("mp4") ? "mp4" : "webm"}`;
    anchorEl.click();
  };

  const saved = meta && result ? Math.max(0, Math.round((1 - result.size / meta.size) * 100)) : 0;
  const selectClass = "h-10 w-full rounded-lg border border-border bg-charcoal-900 px-3 text-sm text-accent-ivory focus:border-accent-cyan/60 focus:outline-none";
  const toggleClass = (active: boolean) => `min-h-10 rounded-lg border px-3 text-xs font-medium transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan ${active ? "border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory" : "border-white/10 bg-charcoal-900 text-muted-foreground hover:border-white/25 hover:text-accent-ivory"}`;

  const stepState = (index: number): "done" | "current" | "todo" => {
    if (index === 0) return meta ? "done" : "current";
    return meta ? "current" : "todo";
  };

  const panel = (
    <section id="video-compressor-tool" aria-label="Video compressor" className="glass-surface mt-10 rounded-2xl border border-border">
      <ol aria-label="Progress" className="flex flex-wrap items-center gap-2 border-b border-white/10 px-5 pb-4 pt-5 text-xs font-medium sm:px-8 xl:px-9">
        {["Add video", "Adjust settings", "Download"].map((label, index) => {
          const state = stepState(index);
          return (
            <li key={label} aria-current={state === "current" ? "step" : undefined} className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 ${state === "done" ? "border-accent-emerald/40 bg-accent-emerald/10 text-accent-emerald" : state === "current" ? "border-accent-cyan/50 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground"}`}>
              {state === "done" ? <CheckCircle2 size={13} aria-hidden="true" /> : <span aria-hidden="true" className="tabular-nums">{index + 1}</span>}
              <span>{label}</span>
              <span className="sr-only">{state === "done" ? "(done)" : state === "current" ? "(current step)" : ""}</span>
            </li>
          );
        })}
      </ol>

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-5 p-5 sm:gap-7 sm:p-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)] lg:gap-8">
        <div className="space-y-5">
          <div>
            <p className="text-sm font-semibold text-accent-ivory">1. Add a video</p>
            <p className="mt-1 text-xs text-muted-foreground">The original stays untouched — you download a smaller copy.</p>
          </div>
          <ImageFilePicker
            accept={ACCEPT}
            title={meta ? "Choose a different video" : "Choose a video"}
            description={`MP4, WebM or MOV · up to ${MAX_MB} MB · iPhone .mov may need Safari`}
            onFile={handleFile}
            actionLabel="Add video"
            replaceLabel="Replace video"
            fileInfo={meta ? { name: meta.name, meta: `${meta.width} × ${meta.height} · ${formatTime(meta.duration)} · ${formatBytes(meta.size)}` } : undefined}
            onClear={clearVideo}
          />
          {notice ? <p role="alert" className="text-xs text-red-400">{notice}</p> : null}
          {offerAdvanced && !busy ? (
            <button type="button" onClick={() => compress(true)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-accent-cyan/50 bg-accent-cyan/10 px-4 text-xs font-semibold text-accent-cyan transition hover:bg-accent-cyan/20 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan">
              Try advanced compression
            </button>
          ) : null}
          {!meta && pendingFile ? (
            <div className="rounded-xl border border-accent-orange/30 bg-accent-orange/5 p-4">
              <p className="text-sm font-semibold text-accent-ivory">{pendingFile.name}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{formatBytes(pendingFile.size)} · your browser can't play this file — advanced compression below can. It stays on your device.</p>
              {engineLoading ? (
                <p className="mt-3 inline-flex items-center gap-2 text-xs text-accent-ivory"><LoaderCircle size={14} className="animate-spin" /> Loading the engine (one time, ~33 MB)…</p>
              ) : (
                <button type="button" onClick={() => void enableAdvanced()} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-accent-cyan px-4 text-xs font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan">Enable advanced compression</button>
              )}
            </div>
          ) : null}

          {meta ? (
            <>
              <div className="border-t border-white/5 pt-5">
                <p className="text-sm font-semibold text-accent-ivory">2. Adjust the output</p>
              </div>

              <div>
                <span className="block text-xs font-medium text-muted-foreground">Target size (optional)</span>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {TARGET_PRESETS_MB.map((preset) => (
                    <button key={preset} type="button" onClick={() => { clearResult(); setTargetMB(targetMB === String(preset) ? "" : String(preset)); }} aria-pressed={targetMB === String(preset)} disabled={busy} className={`min-h-9 rounded-full border px-3 text-[11px] font-medium tabular-nums transition ${targetMB === String(preset) ? "border-accent-cyan/60 bg-accent-cyan/10 text-accent-cyan" : "border-white/10 text-muted-foreground hover:border-accent-cyan/40 hover:text-accent-ivory"}`}>
                      {preset} MB
                    </button>
                  ))}
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <input type="number" min={1} max={MAX_MB} step="any" value={TARGET_PRESETS_MB.includes(Number(targetMB)) ? "" : targetMB} disabled={busy} onChange={(event) => { clearResult(); setTargetMB(event.target.value); }} placeholder="Custom" aria-label="Target size in megabytes" className={`h-9 w-24 rounded-full border bg-charcoal-900 px-3 text-center text-[11px] tabular-nums transition placeholder:text-muted-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${targetMB && !TARGET_PRESETS_MB.includes(Number(targetMB)) ? "border-accent-cyan/60 text-accent-cyan" : "border-white/10 text-accent-ivory hover:border-accent-cyan/40"}`} />
                    MB
                  </label>
                </div>
                {targetBytes > 0 ? <p className="mt-2 text-[11px] leading-4 text-muted-foreground">Quality adjusts automatically to fit your target.</p> : null}
              </div>

              <div>
                <div className={`flex items-center justify-between gap-2 text-xs font-medium ${targetBytes > 0 ? "text-muted-foreground/60" : "text-muted-foreground"}`}>
                  {targetBytes > 0 ? (
                    <label htmlFor="video-quality">Quality</label>
                  ) : (
                    <div className="inline-flex rounded-lg border border-white/10 p-0.5" role="group" aria-label="Quality control mode">
                      <button type="button" onClick={() => { clearResult(); setBitrateMode(false); }} aria-pressed={!bitrateMode} disabled={busy} className={`min-h-7 rounded-md px-2.5 text-[11px] font-medium transition ${!bitrateMode ? "bg-accent-cyan/15 text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"}`}>Quality</button>
                      <button type="button" onClick={() => { clearResult(); setBitrateMode(true); }} aria-pressed={bitrateMode} disabled={busy} className={`min-h-7 rounded-md px-2.5 text-[11px] font-medium transition ${bitrateMode ? "bg-accent-cyan/15 text-accent-cyan" : "text-muted-foreground hover:text-accent-ivory"}`}>Bitrate</button>
                    </div>
                  )}
                  <span className="tabular-nums">{targetBytes > 0 ? "Auto" : bitrateMode ? (customKbps.trim() ? `${customKbps} kbps` : "—") : `${quality}%`}</span>
                </div>
                {bitrateMode && targetBytes === 0 ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 text-[11px] text-muted-foreground">
                      <input type="number" min={50} max={50000} step={50} value={customKbps} disabled={busy} onChange={(event) => { clearResult(); setCustomKbps(event.target.value); }} placeholder={String(Math.max(300, Math.round(estimatedVideoBps / 1000) || 2500))} aria-label="Video bitrate in kilobits per second" className="h-9 w-24 rounded-full border border-white/10 bg-charcoal-900 px-3 text-center text-[11px] tabular-nums text-accent-ivory transition placeholder:text-muted-foreground hover:border-accent-cyan/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
                      kbps
                    </label>
                    <span className="text-[11px] text-muted-foreground">Lower = smaller file</span>
                  </div>
                ) : (
                  <>
                    <input id="video-quality" type="range" min={20} max={96} step={1} value={quality} disabled={busy || targetBytes > 0} onChange={(event) => { clearResult(); setQuality(Number(event.target.value)); }} className="pf-slider mt-1.5 w-full" style={{ "--value": `${((quality - 20) / 76) * 100}%` } as CSSProperties} />
                    <span className="mt-1 flex justify-between text-[10px]"><span>Smaller file</span><span>More detail</span></span>
                  </>
                )}
              </div>

              <button type="button" onClick={() => setShowMore((value) => !value)} aria-expanded={showMore} className="inline-flex min-h-9 w-fit items-center gap-1 rounded-lg px-1 text-xs font-medium text-muted-foreground transition hover:text-accent-ivory">
                <ChevronDown size={14} className={`transition-transform ${showMore ? "rotate-180" : ""}`} /> {showMore ? "Fewer options" : "More options"}
              </button>

              {showMore ? (
                <div className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                    <span className="text-xs font-medium text-muted-foreground sm:w-28 sm:shrink-0">Resolution</span>
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                      {SCALES.map((option) => (
                        <button key={option.value} type="button" onClick={() => { clearResult(); setScale(option.value); }} aria-pressed={scale === option.value} disabled={busy} className={toggleClass(scale === option.value)}>{option.label}</button>
                      ))}
                      {meta && meta.width > 0 && scale !== "100" ? <span className="w-full text-[11px] text-muted-foreground tabular-nums">{meta.width} × {meta.height} → {outWidth} × {outHeight} px</span> : null}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                    <span className="text-xs font-medium text-muted-foreground sm:w-28 sm:shrink-0">Frame rate</span>
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                      {FPS_OPTIONS.map((option) => (
                        <button key={option.value} type="button" onClick={() => { clearResult(); setFps(option.value); }} aria-pressed={fps === option.value} disabled={busy} className={toggleClass(fps === option.value)}>{option.label}</button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                    <label htmlFor="video-format" className="text-xs font-medium text-muted-foreground sm:w-28 sm:shrink-0">Output format</label>
                    <select id="video-format" value={format} disabled={busy} onChange={(event) => { clearResult(); setFormat(event.target.value as Format); }} className={`${selectClass} min-w-0 flex-1 sm:max-w-72`}>
                      <option value="auto">Auto (best for this browser)</option>
                      <option value="mp4" disabled={!mp4Supported}>MP4 · H.264{mp4Supported ? "" : " (not supported)"}</option>
                      <option value="webm" disabled={!webmSupported}>WebM · VP9{webmSupported ? "" : " (not supported)"}</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                    <span className="text-xs font-medium text-muted-foreground sm:w-28 sm:shrink-0">Audio</span>
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                      <button type="button" onClick={() => { clearResult(); setKeepAudio(true); }} aria-pressed={keepAudio} disabled={busy} className={toggleClass(keepAudio)}>Keep</button>
                      <button type="button" onClick={() => { clearResult(); setKeepAudio(false); }} aria-pressed={!keepAudio} disabled={busy} className={toggleClass(!keepAudio)}>Remove</button>
                      {keepAudio ? (
                        <select aria-label="Audio bitrate" value={audioKbps} disabled={busy} onChange={(event) => { clearResult(); setAudioKbps(Number(event.target.value)); }} className="h-10 rounded-lg border border-white/10 bg-charcoal-900 px-2 text-xs text-accent-ivory">
                          {AUDIO_BITRATES.map((kbps) => <option key={kbps} value={kbps}>{kbps} kbps</option>)}
                        </select>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}

              {busy ? (
                <div className="space-y-2 rounded-xl border border-accent-cyan/30 bg-accent-cyan/5 p-4">
                  <div className="flex items-center justify-between text-xs text-accent-ivory">
                    <span className="inline-flex items-center gap-2"><LoaderCircle size={14} className="animate-spin" /> {engineLoading ? "Loading the engine (one time, ~33 MB)…" : advancedMode ? "Compressing…" : "Compressing at playback speed…"}</span>
                    <span className="tabular-nums">{formatTime(progress * meta.duration)} / {formatTime(meta.duration)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-charcoal-800"><div className="h-full rounded-full bg-accent-cyan transition-all" style={{ width: `${Math.round(progress * 100)}%` }} /></div>
                  <button type="button" onClick={cancel} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-muted-foreground hover:text-accent-orange"><Square size={12} /> Cancel</button>
                </div>
              ) : (
                <div className="space-y-3 border-t border-white/5 pt-5">
                  {advancedMode ? <p className="text-[11px] leading-4 text-muted-foreground">Advanced mode · any format works, stays on your device</p> : null}
                  {expectedBytes > 0 ? <p className="text-[11px] text-muted-foreground tabular-nums">Expected output ≈ {formatBytes(expectedBytes)}{shownVideoKbps > 0 ? ` · ${shownVideoKbps} kbps video` : ""}</p> : null}
                  <button type="button" onClick={() => compress()} disabled={!meta || busy} className="min-h-12 w-full rounded-xl bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan disabled:cursor-not-allowed disabled:opacity-60">
                    {advancedMode ? "Compress video (advanced)" : "Compress video"}
                  </button>
                </div>
              )}
            </>
          ) : null}
        </div>

        <div className="flex min-h-[18rem] flex-col rounded-2xl border border-border bg-charcoal-900/40 p-5 text-center sm:min-h-[24rem] sm:p-7">
          <p className="self-start text-sm font-semibold text-accent-ivory">3. Preview and download</p>
          <div className="flex flex-1 flex-col items-center justify-center">
            {meta ? (
              <>
                <div ref={processingHostRef} className="flex w-full flex-col items-center justify-center" />
                {result ? (
                  <>
                    <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
                      <span className="rounded-lg border border-border px-3 py-1.5 tabular-nums text-muted-foreground">{formatBytes(meta.size)}</span>
                      <span aria-hidden="true" className="text-muted-foreground">→</span>
                      <span className="rounded-lg border border-accent-emerald/40 bg-accent-emerald/10 px-3 py-1.5 font-semibold tabular-nums text-accent-emerald">{formatBytes(result.size)}</span>
                      <span className="rounded-lg border border-accent-emerald/40 bg-accent-emerald/10 px-3 py-1.5 text-xs font-semibold text-accent-emerald">saved {saved}%</span>
                    </div>
                    <video src={result.url} controls className="mt-4 max-h-[22rem] w-auto max-w-full rounded-xl border border-border" />
                    <button type="button" onClick={download} className="mt-4 inline-flex min-h-11 w-full max-w-xs items-center justify-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 transition hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan">
                      <Download size={16} aria-hidden="true" /> Download compressed video
                    </button>
                    <p className="mt-2 text-[11px] text-muted-foreground">Saved as {meta.name.replace(/\.[^.]+$/, "")}-compressed.{result.mime.includes("mp4") ? "mp4" : "webm"}</p>
                  </>
                ) : busy ? (
                  <p className="mt-3 text-xs text-muted-foreground">Compressing — keep this tab open; the result appears here.</p>
                ) : objectUrl ? (
                  <>
                    <video src={objectUrl} muted controls playsInline className="max-h-[22rem] w-auto max-w-full rounded-xl border border-border" />
                    {expectedBytes > 0 ? (
                      <p className="mt-3 text-xs text-muted-foreground tabular-nums">
                        Estimated {formatBytes(meta.size)} → <strong className="font-semibold text-accent-ivory">≈{formatBytes(expectedBytes)}</strong>{shownVideoKbps > 0 ? ` at ${shownVideoKbps} kbps video` : ""}{" "}
                        <span className={expectedSavedPct > 0 ? "font-semibold text-accent-emerald" : expectedSavedPct < 0 ? "font-semibold text-accent-orange" : "text-muted-foreground"}>
                          {expectedSavedPct > 0 ? `· ${expectedSavedPct}% smaller estimated` : expectedSavedPct < 0 ? `· ${Math.abs(expectedSavedPct)}% larger estimated` : "· same size estimated"}
                        </span>
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-muted-foreground">Adjust the settings, then press Compress video.</p>
                  </>
                ) : (
                  <>
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><Film size={22} aria-hidden="true" /></div>
                    <p className="mt-4 text-sm font-medium text-accent-ivory">Ready to compress</p>
                    {expectedBytes > 0 ? (
                      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                        Estimated {formatBytes(meta.size)} → <strong className="font-semibold text-accent-ivory">≈{formatBytes(expectedBytes)}</strong>{shownVideoKbps > 0 ? ` at ${shownVideoKbps} kbps video` : ""}{" "}
                        <span className={expectedSavedPct > 0 ? "font-semibold text-accent-emerald" : expectedSavedPct < 0 ? "font-semibold text-accent-orange" : "text-muted-foreground"}>
                          {expectedSavedPct > 0 ? `· ${expectedSavedPct}% smaller estimated` : expectedSavedPct < 0 ? `· ${Math.abs(expectedSavedPct)}% larger estimated` : "· same size estimated"}
                        </span>
                      </p>
                    ) : null}
                    <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">Adjust the settings, then press Compress video. The result appears here.</p>
                  </>
                )}
              </>
            ) : (
              <>
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent-cyan/10 text-accent-cyan"><Film size={22} aria-hidden="true" /></div>
                <p className="mt-4 text-sm font-medium text-accent-ivory">Add a video to begin</p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">The preview, output size estimate and download button will show up here.</p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
  if (layout === "panel") return panel;
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
      <header className="mx-auto max-w-7xl pt-8 text-left">
        {headingLevel === "h1" ? <h1 className="m-0 font-display text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Compress videos online</h1> : <h2 className="m-0 font-display text-2xl font-semibold tracking-tight text-accent-ivory sm:text-3xl">Compress videos online</h2>}
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Shrink MP4 and WebM files to a target size or quality, right in your browser. Free, private and no sign-up.</p>
      </header>
      {panel}
    </div>
  );
}
