/**
 * Advanced video compression with ffmpeg compiled to WebAssembly. This runs
 * entirely in the user's browser (nothing uploads) and decodes codecs the
 * browser itself cannot — e.g. iPhone HEVC .mov files in Chrome or Firefox.
 * The engine (~33 MB) is self-hosted from /ffmpeg and downloaded only when a
 * file needs it, then cached by the browser.
 */
import type { FFmpeg } from "@ffmpeg/ffmpeg";

let ffmpegInstance: FFmpeg | null = null;
let loadPromise: Promise<FFmpeg> | null = null;

export function ffmpegLoaded(): boolean {
  return ffmpegInstance !== null;
}

export async function loadFfmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance) return ffmpegInstance;
  if (!loadPromise) {
    loadPromise = (async () => {
      const { FFmpeg: FFmpegCtor } = await import("@ffmpeg/ffmpeg");
      const ffmpeg = new FFmpegCtor();
      // The engine is ~33 MB but Cloudflare Pages rejects single files over
      // 25 MB, so it ships as two parts and is reassembled into one Blob here.
      const [part0, part1] = await Promise.all([
        fetch("/ffmpeg/ffmpeg-core.wasm.part0").then((r) => {
          if (!r.ok) throw new Error("engine part 0 missing");
          return r.arrayBuffer();
        }),
        fetch("/ffmpeg/ffmpeg-core.wasm.part1").then((r) => {
          if (!r.ok) throw new Error("engine part 1 missing");
          return r.arrayBuffer();
        }),
      ]);
      const wasmBlobUrl = URL.createObjectURL(new Blob([part0, part1], { type: "application/wasm" }));
      await ffmpeg.load({
        coreURL: "/ffmpeg/ffmpeg-core.js",
        wasmURL: wasmBlobUrl,
      });
      ffmpegInstance = ffmpeg;
      return ffmpeg;
    })();
    loadPromise.catch(() => {
      loadPromise = null;
    });
  }
  return loadPromise;
}

/** Stops a running job and unloads the engine (used by Cancel). */
export function terminateFfmpeg(): void {
  if (ffmpegInstance) {
    try {
      ffmpegInstance.terminate();
    } catch {
      // Already gone.
    }
  }
  ffmpegInstance = null;
  loadPromise = null;
}

type FfmpegLog = { message: string };

async function readInputInfo(ffmpeg: FFmpeg, inputName: string): Promise<{ width: number; height: number; duration: number }> {
  let width = 0;
  let height = 0;
  let duration = 0;
  const onLog = ({ message }: FfmpegLog) => {
    const d = message.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
    if (d) duration = Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]);
    const v = message.match(/Video:.*?,\s*(\d{2,5})x(\d{2,5})[\s,]/);
    if (v && !width) {
      width = Number(v[1]);
      height = Number(v[2]);
    }
  };
  ffmpeg.on("log", onLog);
  try {
    // "-i" without output exits non-zero but logs the full stream info first.
    await ffmpeg.exec(["-i", inputName]);
  } catch {
    // Expected: no output specified.
  } finally {
    ffmpeg.off("log", onLog);
  }
  return { width, height, duration };
}

/** Probes width/height/duration of any file ffmpeg can read, including HEVC .mov. */
export async function probeVideoWithFfmpeg(file: File): Promise<{ width: number; height: number; duration: number } | null> {
  try {
    const ffmpeg = await loadFfmpeg();
    const { fetchFile } = await import("@ffmpeg/util");
    const inputName = "probe" + extensionOf(file.name);
    await ffmpeg.writeFile(inputName, await fetchFile(file));
    try {
      const info = await readInputInfo(ffmpeg, inputName);
      return info.width && info.duration ? info : info.duration ? info : null;
    } finally {
      await ffmpeg.deleteFile(inputName).catch(() => {});
    }
  } catch {
    return null;
  }
}

export type AdvancedOptions = {
  targetMB: number | null;
  quality: number; // 20..96 slider
  videoKbps: number | null; // explicit video bitrate; null = derive from target/quality
  scalePercent: number; // 100 | 75 | 50 | 25
  fps: number | null; // null = keep source
  keepAudio: boolean;
  audioKbps: number;
};

function extensionOf(name: string): string {
  const match = name.match(/(\.[A-Za-z0-9]+)$/);
  return match ? match[1].toLowerCase() : ".mp4";
}

/**
 * Compresses any decodable video to H.264 MP4. Progress is reported 0..1.
 * Throws on failure; call terminateFfmpeg() from Cancel to abort a run.
 */
export async function compressWithFfmpeg(
  file: File,
  options: AdvancedOptions,
  onProgress: (fraction: number) => void,
): Promise<{ blob: Blob; mime: "video/mp4" }> {
  const ffmpeg = await loadFfmpeg();
  const { fetchFile } = await import("@ffmpeg/util");
  const inputName = "input" + extensionOf(file.name);
  const outputName = "output.mp4";
  await ffmpeg.writeFile(inputName, await fetchFile(file));

  try {
    const info = await readInputInfo(ffmpeg, inputName);
    const duration = info.duration;

    const args: string[] = ["-i", inputName];
    if (options.scalePercent !== 100) {
      args.push("-vf", `scale=iw*${options.scalePercent / 100}:ih*${options.scalePercent / 100}`);
    }
    if (options.fps) args.push("-r", String(options.fps));
    let audioHandled = false;
    if (options.targetMB && duration > 0) {
      // Fit both streams into the budget: audio at most 30% and dropped
      // entirely for very small targets, so tiny targets are actually honored.
      const totalBps = (options.targetMB * 1024 * 1024 * 8) / duration;
      const audioBps = options.keepAudio && totalBps >= 64_000 ? Math.min(options.audioKbps * 1000, Math.floor(totalBps * 0.3)) : 0;
      const videoBps = Math.max(8_000, totalBps - audioBps);
      args.push("-c:v", "libx264", "-preset", "veryfast", "-b:v", String(Math.round(videoBps)));
      if (audioBps > 0) args.push("-c:a", "aac", "-b:a", `${Math.max(16, Math.round(audioBps / 1000))}k`);
      else args.push("-an");
      audioHandled = true;
    } else if (options.videoKbps) {
      args.push("-c:v", "libx264", "-preset", "veryfast", "-b:v", `${Math.max(50, Math.round(options.videoKbps))}k`);
    } else {
      // Quality slider maps to CRF: 96 -> 18 (best), 20 -> 40 (smallest).
      const crf = Math.round(40 - ((options.quality - 20) / 76) * 22);
      args.push("-c:v", "libx264", "-preset", "veryfast", "-crf", String(Math.min(40, Math.max(18, crf))));
    }
    if (!audioHandled) {
      if (options.keepAudio) args.push("-c:a", "aac", "-b:a", `${options.audioKbps}k`);
      else args.push("-an");
    }
    args.push("-movflags", "+faststart", "-y", outputName);

    const onProg = ({ time }: { progress: number; time: number }) => {
      if (duration > 0) onProgress(Math.min(1, Math.max(0, time / 1e6 / duration)));
    };
    ffmpeg.on("progress", onProg);
    try {
      const exitCode = await ffmpeg.exec(args);
      if (exitCode !== 0) throw new Error(`ffmpeg exited with code ${exitCode}`);
    } finally {
      ffmpeg.off("progress", onProg);
    }

    const data = await ffmpeg.readFile(outputName);
    const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
    const exact = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    return { blob: new Blob([exact], { type: "video/mp4" }), mime: "video/mp4" };
  } finally {
    await ffmpeg.deleteFile(inputName).catch(() => {});
    await ffmpeg.deleteFile(outputName).catch(() => {});
  }
}
