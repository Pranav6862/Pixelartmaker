/**
 * AI depth estimation for the 3D view (opt-in, lazy-loaded).
 *
 * A small Depth Anything V2 model (about 27 MB, int8) runs entirely in the
 * browser through onnxruntime-web. Nothing is uploaded: the model and the
 * runtime both execute locally, so the artwork never leaves the device.
 *
 * The model file is fetched once from Hugging Face and cached by the
 * browser, so later uses start instantly. The result is a depth map the 3D
 * generator uses to give each part its own thickness — a blade reads
 * thinner than its guard — instead of one uniform extrusion.
 *
 * This module is only imported when the user turns "AI depth" on, so the
 * runtime and the model stay off the main bundle and never slow the
 * default generator.
 */

export interface DepthMap {
  /** Row-major depth values, normalized to 0..1 (higher = closer). */
  data: Float32Array;
  width: number;
  height: number;
  /**
   * Standard deviation of the subject's normalized depth. Near zero means the
   * model read the artwork as flat, so thickness can barely vary.
   */
  spread: number;
}

/** Called with 0..1 download progress while the model loads. */
export type DepthProgress = (fraction: number) => void;

const MODEL_URL =
  "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_quantized.onnx";
/** Approximate size, used only when the server omits Content-Length. */
const MODEL_BYTES = 27_258_801;
/** Square input the model expects (trained and exported at this size). */
const MODEL_INPUT = 518;

// ImageNet constants from the model's preprocessor_config.json.
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

type OrtModule = typeof import("onnxruntime-web");
type Session = import("onnxruntime-web").InferenceSession;

let ortPromise: Promise<OrtModule> | null = null;
let sessionPromise: Promise<Session> | null = null;

async function loadOrt(): Promise<OrtModule> {
  if (!ortPromise) {
    ortPromise = import("onnxruntime-web").then((ort) => {
      // The runtime's WASM binaries are served with the site, so the model
      // runs from our own origin with no third-party CDN in the path.
      const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
      ort.env.wasm.wasmPaths = `${base}/ort/`;
      // Single-threaded WASM needs no cross-origin isolation headers, which a
      // static export cannot set. It is still fast enough for one image.
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;
      return ort;
    });
  }
  return ortPromise;
}

/** Fetch the model with progress, then build the inference session once. */
async function getSession(onProgress?: DepthProgress): Promise<Session> {
  if (sessionPromise) {
    onProgress?.(1);
    return sessionPromise;
  }
  sessionPromise = (async () => {
    const ort = await loadOrt();
    const response = await fetch(MODEL_URL);
    if (!response.ok) throw new Error(`Depth model download failed (${response.status}).`);
    const total = Number(response.headers.get("content-length")) || MODEL_BYTES;

    let buffer: ArrayBuffer;
    const body = response.body;
    if (body) {
      const reader = body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          onProgress?.(Math.min(0.99, received / total));
        }
      }
      const bytes = new Uint8Array(received);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
      buffer = bytes.buffer as ArrayBuffer;
    } else {
      buffer = await response.arrayBuffer();
    }

    onProgress?.(1);
    return ort.InferenceSession.create(buffer, { executionProviders: ["wasm"] });
  })();
  // A failed load must not poison the module: allow a retry next time.
  sessionPromise.catch(() => {
    sessionPromise = null;
  });
  return sessionPromise;
}

/**
 * Estimate a normalized depth map for the source. Values are min-max scaled
 * to 0..1 so the 3D generator can use them directly as a thickness cue.
 * Throws if the model cannot be loaded or run.
 */
export async function estimateDepth(
  source: HTMLImageElement | HTMLCanvasElement,
  onProgress?: DepthProgress,
): Promise<DepthMap> {
  const ort = await loadOrt();
  const session = await getSession(onProgress);

  const inputName = session.inputNames[0];
  // Depth Anything V2 is trained and exported at 518×518.
  const width = MODEL_INPUT;
  const height = MODEL_INPUT;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Your browser could not prepare the depth model.");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  // The map is stretched to the artwork box, and the generator reads it with
  // the same normalized coordinates, so the two line up exactly.
  context.drawImage(source, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;

  const plane = width * height;
  const input = new Float32Array(3 * plane);
  for (let i = 0; i < plane; i += 1) {
    const p = i * 4;
    for (let c = 0; c < 3; c += 1) {
      input[c * plane + i] = (pixels[p + c] / 255 - MEAN[c]) / STD[c];
    }
  }

  const tensor = new ort.Tensor("float32", input, [1, 3, height, width]);
  const results = await session.run({ [inputName]: tensor });
  const outputName = session.outputNames[0];
  const output = results[outputName];
  const raw = output.data as Float32Array;

  // Min-max normalize to 0..1 (higher = closer to the viewer). The range is
  // measured over the artwork only: pixel art usually sits on a transparent
  // background, and letting that empty margin set the scale squashes every
  // part of the subject into one thickness.
  const subject = (i: number) => i * 4 + 3 < pixels.length && pixels[i * 4 + 3] >= 128;
  const scan = (opaqueOnly: boolean) => {
    let lo = Number.POSITIVE_INFINITY;
    let hi = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < raw.length; i += 1) {
      if (opaqueOnly && !subject(i)) continue;
      const v = raw[i];
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    return { lo, hi };
  };
  let { lo: min, hi: max } = scan(true);
  // A fully transparent read (or a mask mismatch) falls back to the whole frame.
  if (!Number.isFinite(min) || !Number.isFinite(max) || max - min <= 1e-6) {
    ({ lo: min, hi: max } = scan(false));
  }
  const range = max - min || 1;
  const data = new Float32Array(raw.length);
  let sum = 0;
  let sumSquares = 0;
  let counted = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const value = Math.min(1, Math.max(0, (raw[i] - min) / range));
    data[i] = value;
    if (subject(i)) {
      sum += value;
      sumSquares += value * value;
      counted += 1;
    }
  }
  const mean = counted > 0 ? sum / counted : 0;
  const spread = counted > 0 ? Math.sqrt(Math.max(0, sumSquares / counted - mean * mean)) : 0;

  // The map is square; derive its side from the output length so a different
  // export size still maps correctly onto the artwork.
  const side = Math.round(Math.sqrt(raw.length));
  if (side > 0 && side * side === raw.length) {
    return { data, width: side, height: side, spread };
  }
  return { data, width: Math.round(raw.length / height), height, spread };
}
