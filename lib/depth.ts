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
/**
 * The deploy build copies the model next to the site (scripts/fetch-depth-model.mjs)
 * and splits it to stay under the per-file limit. Loading from our own origin
 * avoids the third-party network entirely, which is what made this fail on
 * networks where huggingface.co does not answer.
 */
const LOCAL_PARTS = ["depth-model.part0", "depth-model.part1", "depth-model.part2"];
/**
 * Mirror of the same parts on the GitHub Pages deployment, which serves them
 * with permissive CORS. Used when the current host was built without the
 * model (the Cloudflare build does not always run the copy step).
 */
const MIRROR_BASE = "https://pranav6862.github.io/Pixelartmaker/ort/";
/** Approximate size, used only when the server omits Content-Length. */
const MODEL_BYTES = 27_258_801;
/** Square input the model expects (trained and exported at this size). */
const MODEL_INPUT = 518;

// ImageNet constants from the model's preprocessor_config.json.
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

type OrtModule = typeof import("onnxruntime-web/wasm");
type Session = import("onnxruntime-web/wasm").InferenceSession;

let ortPromise: Promise<OrtModule> | null = null;
let sessionPromise: Promise<Session> | null = null;

async function loadOrt(): Promise<OrtModule> {
  if (!ortPromise) {
    // The wasm-only build: the default entry pulls the jsep runtime, whose
    // extra binary we do not ship, which left every session with
    // "no available backend found". This entry uses the plain simd build.
    ortPromise = import("onnxruntime-web/wasm").then((ort) => {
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

/** Stream a response into memory, reporting progress against `total`. */
async function readWithProgress(
  response: Response,
  received: number,
  total: number,
  onProgress?: DepthProgress,
): Promise<Uint8Array> {
  const body = response.body;
  if (!body) return new Uint8Array(await response.arrayBuffer());
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let count = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      count += value.byteLength;
      onProgress?.(Math.min(0.99, (received + count) / total));
    }
  }
  const out = new Uint8Array(count);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/** Try the copy served with the site; returns null when the build did not ship one. */
async function loadParts(base: string, onProgress?: DepthProgress): Promise<ArrayBuffer | null> {
  const first = await fetch(`${base}${LOCAL_PARTS[0]}`);
  if (!first.ok) return null;
  const parts: Uint8Array[] = [await readWithProgress(first, 0, MODEL_BYTES, onProgress)];
  let received = parts[0].byteLength;
  // Remaining parts are optional: a build may ship one big part or none.
  for (const name of LOCAL_PARTS.slice(1)) {
    const response = await fetch(`${base}${name}`);
    if (!response.ok) break;
    const part = await readWithProgress(response, received, MODEL_BYTES, onProgress);
    parts.push(part);
    received += part.byteLength;
  }
  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.byteLength;
  }
  return bytes.buffer as ArrayBuffer;
}

/** Same origin, then the Pages mirror, then the model host. */
async function loadModelBytes(onProgress?: DepthProgress): Promise<ArrayBuffer> {
  const origin = `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ort/`;
  for (const base of [origin, MIRROR_BASE]) {
    try {
      const parts = await loadParts(base, onProgress);
      if (parts) return parts;
    } catch {
      // Try the next source.
    }
  }
  const response = await fetch(MODEL_URL);
  if (!response.ok) throw new Error(`model download failed (${response.status})`);
  const total = Number(response.headers.get("content-length")) || MODEL_BYTES;
  const bytes = await readWithProgress(response, 0, total, onProgress);
  return bytes.buffer as ArrayBuffer;
}

/** Fetch the model with progress, then build the inference session once. */
async function getSession(onProgress?: DepthProgress): Promise<Session> {
  if (sessionPromise) {
    onProgress?.(1);
    return sessionPromise;
  }
  sessionPromise = (async () => {
    const ort = await loadOrt();
    const buffer = await loadModelBytes(onProgress);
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
 * Grow opaque colours outwards into the transparent area, nearest neighbour
 * first. A blank canvas is transparent black, so every see-through pixel
 * reaches the model as pure black: a subject's own dark tones then compete
 * with that black and the model treats them as far away, flattening the
 * relief exactly where the artwork is darkest. Filling with the artwork's own
 * surrounding colours means the model only ever sees artwork.
 */
function fillTransparent(pixels: Uint8ClampedArray, width: number, height: number): void {
  const total = width * height;
  const seen = new Uint8Array(total);
  const queue: number[] = [];
  // Only visibly opaque pixels seed the fill. Downscaling leaves a ring of
  // almost invisible pixels (alpha 1-3) around the artwork whose colour is
  // black; seeding from those would paint the background black again.
  for (let i = 0; i < total; i += 1) {
    if (pixels[i * 4 + 3] >= 128) {
      seen[i] = 1;
      queue.push(i);
    }
  }
  if (queue.length === 0) return;
  const neighbours = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  let head = 0;
  while (head < queue.length) {
    const p = queue[head];
    head += 1;
    const x = p % width;
    const y = (p - x) / width;
    for (const [dx, dy] of neighbours) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const np = ny * width + nx;
      if (seen[np]) continue;
      seen[np] = 1;
      pixels[np * 4] = pixels[p * 4];
      pixels[np * 4 + 1] = pixels[p * 4 + 1];
      pixels[np * 4 + 2] = pixels[p * 4 + 2];
      pixels[np * 4 + 3] = 255;
      queue.push(np);
    }
  }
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
  fillTransparent(pixels, width, height);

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
  // The raw prediction is per-pixel noisy. Editing thickness straight from it
  // makes the surface look chewed, so smooth the map before it is used. Two
  // box passes are cheap and keep the large shapes intact.
  const smooth = (input: Float32Array) => {
    const out = new Float32Array(input.length);
    for (let y = 0; y < 518; y += 1) {
      for (let x = 0; x < 518; x += 1) {
        if (x >= 518 || y * 518 + x >= input.length) continue;
        let total = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= 518 || ny >= 518) continue;
            const index = ny * 518 + nx;
            if (index >= input.length) continue;
            total += input[index];
            count += 1;
          }
        }
        out[y * 518 + x] = count > 0 ? total / count : input[y * 518 + x];
      }
    }
    return out;
  };
  if (raw.length === 518 * 518) {
    const once = smooth(data);
    data.set(smooth(once));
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

