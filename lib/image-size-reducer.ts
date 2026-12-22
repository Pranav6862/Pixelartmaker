export type OutputMime = "image/jpeg" | "image/png" | "image/webp" | "image/avif" | "image/bmp" | "image/gif" | "image/svg+xml";
export type ResizeSettings = {
  enabled: boolean;
  mode: "dimensions" | "percent";
  width: number;
  height: number;
  percent: number;
  maintainAspectRatio: boolean;
  /** When enabled in dimensions mode, use width as the sole bound and derive height per image. */
  widthOnly?: boolean;
  /**
   * How the image meets the target box in dimensions mode: "contain" fits
   * inside the bounds without cropping (default), "cover" fills the bounds and
   * center-crops the overflow, "pad" fits the whole image and pads the output
   * to the exact bounds on white. Ignored in percent mode and with widthOnly.
   */
  fit?: "contain" | "cover" | "pad";
};
export type ReductionSettings = {
  format: OutputMime;
  quality: number;
  mode: "quality" | "target";
  targetKB: number;
  resize: ResizeSettings;
  minimumTargetQuality?: number;
  preserveTargetDimensions?: boolean;
};
export type ReductionResult = {
  blob: Blob;
  width: number;
  height: number;
  targetMet: boolean | null;
  resizedForTarget: boolean;
  qualityAdjusted?: boolean;
  alreadyOptimized?: boolean;
};

export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_BATCH_FILES = 10;
export const MAX_OUTPUT_SIDE = 4096;
const MIN_TARGET_SIDE = 16;
const INPUT_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/bmp", "image/heic", "image/heif"]);
const EXTENSION_MIMES: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  avif: "image/avif", gif: "image/gif", bmp: "image/bmp", heic: "image/heic", heif: "image/heif",
};

export function inputMime(file: File): string {
  const declared = file.type.toLowerCase();
  if (INPUT_MIMES.has(declared)) return declared;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXTENSION_MIMES[extension] ?? declared;
}

export function outputExtension(mime: OutputMime): string {
  return mime === "image/jpeg" ? "jpg" : mime === "image/bmp" ? "bmp" : mime === "image/svg+xml" ? "svg" : mime.split("/")[1];
}

export function outputLabel(mime: OutputMime): string {
  return mime === "image/jpeg" ? "JPEG" : mime === "image/png" ? "PNG" : mime === "image/webp" ? "WebP" : mime === "image/avif" ? "AVIF" : mime === "image/bmp" ? "BMP" : mime === "image/svg+xml" ? "SVG (vector trace)" : "GIF";
}

export async function supportedOutputMimes(): Promise<OutputMime[]> {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const candidates: OutputMime[] = ["image/webp", "image/jpeg", "image/png", "image/avif"];
  const supported: OutputMime[] = [];
  for (const mime of candidates) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, 0.8));
    if (blob?.type === mime) supported.push(mime);
  }
  // BMP and GIF use deterministic local encoders; no native canvas encoder required.
  supported.push("image/bmp", "image/gif");
  return supported;
}

/** Reads GIF block structure so animated GIFs are never silently flattened. */
export async function gifFrameCount(file: File): Promise<number> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length < 13 || (new TextDecoder().decode(bytes.subarray(0, 6)) !== "GIF87a" && new TextDecoder().decode(bytes.subarray(0, 6)) !== "GIF89a")) {
    throw new Error("This GIF file is incomplete or invalid.");
  }
  const packed = bytes[10];
  let offset = 13;
  if (packed & 0x80) offset += 3 * (1 << ((packed & 0x07) + 1));
  let frames = 0;
  while (offset < bytes.length) {
    const marker = bytes[offset++];
    if (marker === 0x3b) return frames;
    if (marker === 0x21) {
      if (offset >= bytes.length) break;
      offset += 1; // extension label
      while (offset < bytes.length) {
        const size = bytes[offset++];
        if (size === 0) break;
        offset += size;
      }
      continue;
    }
    if (marker === 0x2c) {
      if (offset + 9 > bytes.length) break;
      const imagePacked = bytes[offset + 8];
      offset += 9;
      if (imagePacked & 0x80) offset += 3 * (1 << ((imagePacked & 0x07) + 1));
      if (offset >= bytes.length) break;
      offset += 1; // LZW minimum code size
      while (offset < bytes.length) {
        const size = bytes[offset++];
        if (size === 0) break;
        offset += size;
      }
      frames += 1;
      continue;
    }
    throw new Error("This GIF file has an unsupported structure.");
  }
  if (!frames) throw new Error("This GIF file is incomplete or invalid.");
  return frames;
}

export async function encodeGif(width: number, height: number, rgba: Uint8ClampedArray, maxColors = 256): Promise<Blob> {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || rgba.length !== width * height * 4) {
    throw new Error("Invalid pixel data for GIF encoding.");
  }
  const { GIFEncoder, quantize, applyPalette } = (await import("gifenc")).default;
  const palette = quantize(rgba, Math.max(2, Math.min(256, Math.round(maxColors))));
  const indexed = applyPalette(rgba, palette);
  const encoder = GIFEncoder();
  encoder.writeFrame(indexed, width, height, { palette, delay: 0 });
  encoder.finish();
  const encoded = encoder.bytes();
  const owned = new Uint8Array(encoded.byteLength);
  owned.set(encoded);
  return new Blob([owned.buffer], { type: "image/gif" });
}

export function encodeBmp(width: number, height: number, rgba: Uint8ClampedArray): Blob {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || rgba.length !== width * height * 4) {
    throw new Error("Invalid pixel data for BMP encoding.");
  }
  const rowStride = Math.ceil((width * 3) / 4) * 4;
  const pixelBytes = rowStride * height;
  const buffer = new ArrayBuffer(54 + pixelBytes);
  const view = new DataView(buffer);
  view.setUint8(0, 0x42); view.setUint8(1, 0x4d);
  view.setUint32(2, buffer.byteLength, true);
  view.setUint32(10, 54, true);
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true);
  view.setUint16(28, 24, true);
  view.setUint32(34, pixelBytes, true);
  for (let y = 0; y < height; y += 1) {
    const row = 54 + (height - 1 - y) * rowStride;
    for (let x = 0; x < width; x += 1) {
      const source = (y * width + x) * 4;
      const alpha = rgba[source + 3] / 255;
      const offset = row + x * 3;
      // 24-bit BMP has no alpha; composite partial transparency onto white.
      view.setUint8(offset, Math.round(rgba[source + 2] * alpha + 255 * (1 - alpha)));
      view.setUint8(offset + 1, Math.round(rgba[source + 1] * alpha + 255 * (1 - alpha)));
      view.setUint8(offset + 2, Math.round(rgba[source] * alpha + 255 * (1 - alpha)));
    }
  }
  return new Blob([buffer], { type: "image/bmp" });
}

function canvasBlob(canvas: HTMLCanvasElement, mime: OutputMime, quality: number): Promise<Blob> {
  if (mime === "image/gif") {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return Promise.reject(new Error("Canvas is not available in this browser."));
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const colors = 2 + Math.round(Math.max(0, Math.min(1, quality)) * 254);
    return encodeGif(canvas.width, canvas.height, pixels, colors);
  }
  if (mime === "image/bmp") {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return Promise.reject(new Error("Canvas is not available in this browser."));
    return Promise.resolve(encodeBmp(canvas.width, canvas.height, context.getImageData(0, 0, canvas.width, canvas.height).data));
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error("Your browser could not encode this image."));
      if (blob.type !== mime) return reject(new Error(`${outputLabel(mime)} encoding is not supported by this browser.`));
      resolve(blob);
    }, mime, quality);
  });
}

export function resizedDimensions(width: number, height: number, settings: ResizeSettings): { width: number; height: number } {
  if (!settings.enabled) return { width, height };
  if (settings.mode === "percent") {
    const scale = Math.max(0.01, Math.min(5, settings.percent / 100));
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
  }
  const requestedWidth = Math.max(1, Math.round(settings.width || width));
  const requestedHeight = Math.max(1, Math.round(settings.height || height));
  if (settings.fit === "cover" && !settings.widthOnly) {
    // Cover fills the box exactly (upscaling if needed); drawAt center-crops.
    return { width: requestedWidth, height: requestedHeight };
  }
  if ((settings.fit === "cover" || settings.fit === "pad") && !settings.widthOnly) {
    // Cover fills the box exactly (drawAt center-crops); pad outputs the exact
    // box with the image fitted inside on white. Both may upscale.
    return { width: requestedWidth, height: requestedHeight };
  }
  if (settings.maintainAspectRatio) {
    const scale = Math.min(1, requestedWidth / width, settings.widthOnly ? 1 : requestedHeight / height);
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
  }
  return { width: requestedWidth, height: requestedHeight };
}

async function browserDecodableBlob(file: File): Promise<Blob> {
  if (inputMime(file) !== "image/heic" && inputMime(file) !== "image/heif") return file;
  try {
    const heic2any = (await import("heic2any")).default;
    const decoded = await heic2any({ blob: file, toType: "image/png" });
    return Array.isArray(decoded) ? decoded[0] : decoded;
  } catch {
    throw new Error("Could not decode this HEIC/HEIF photo. Try another browser or save it as JPEG first.");
  }
}

export async function previewReduceImage(file: File, settings: ReductionSettings, maxEdge = 384): Promise<ReductionResult & { estimateScale: number }> {
  if (!INPUT_MIMES.has(inputMime(file))) throw new Error("Unsupported file type. Choose JPEG, PNG, WebP, AVIF, GIF, or BMP.");
  if (file.size > MAX_FILE_BYTES) throw new Error("This file is over the 20 MB limit.");
  const bitmap = await createImageBitmap(await browserDecodableBlob(file), { imageOrientation: "from-image" });
  try {
    if (bitmap.width * bitmap.height > 100_000_000) throw new Error("This image has too many pixels for safe browser processing.");
    // For images up to 12 MP, encode directly so the live preview and estimated byte size match the final Compress output accurately.
    if (bitmap.width * bitmap.height <= 12_000_000 && settings.mode === "quality") {
      const exact = await reduceImage(file, settings);
      return { ...exact, estimateScale: 1 };
    }
    const ratio = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * ratio));
    const height = Math.max(1, Math.round(bitmap.height * ratio));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available in this browser.");
    context.drawImage(bitmap, 0, 0, width, height);
    const proxyBlob = await canvasBlob(canvas, "image/png", 1);
    const proxyFile = new File([proxyBlob], file.name.replace(/\.[^.]+$/, "") + "-preview.png", { type: "image/png" });
    const scaledTargetKB = Math.max(5, Math.round(settings.targetKB * (width * height) / (bitmap.width * bitmap.height)));
    const preview = await reduceImage(proxyFile, { ...settings, targetKB: scaledTargetKB });
    let target = resizedDimensions(bitmap.width, bitmap.height, settings.resize);
    const outputScale = Math.min(1, MAX_OUTPUT_SIDE / Math.max(target.width, target.height));
    target = { width: Math.max(1, Math.round(target.width * outputScale)), height: Math.max(1, Math.round(target.height * outputScale)) };
    const areaScale = (target.width * target.height) / (preview.width * preview.height);
    const estimatedOutputBytes = settings.mode === "target" && preview.targetMet
      ? Math.max(5, settings.targetKB) * 1024
      : preview.blob.size * areaScale;
    const estimateScale = estimatedOutputBytes / preview.blob.size;
    const dimensionScale = Math.sqrt(areaScale);
    return {
      ...preview,
      width: Math.min(target.width, Math.max(1, Math.round(preview.width * dimensionScale))),
      height: Math.min(target.height, Math.max(1, Math.round(preview.height * dimensionScale))),
      estimateScale,
    };
  } finally {
    bitmap.close();
  }
}

export async function reduceImage(file: File, settings: ReductionSettings): Promise<ReductionResult> {
  if (!INPUT_MIMES.has(inputMime(file))) throw new Error("Unsupported file type. Choose JPEG, PNG, WebP, AVIF, GIF, or BMP.");
  if (file.size > MAX_FILE_BYTES) throw new Error("This file is over the 20 MB limit. Resize it first or choose a smaller file.");
  if (inputMime(file) === "image/gif") {
    const frames = await gifFrameCount(file);
    if (frames > 1) throw new Error("This GIF is animated. To avoid losing animation, animated GIFs are not converted here. Use a static image instead.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(await browserDecodableBlob(file), { imageOrientation: "from-image" });
  } catch {
    throw new Error("This browser could not decode the file. It may be damaged or this image format may not be supported here.");
  }
  try {
    if (bitmap.width * bitmap.height > 100_000_000) throw new Error("This image has too many pixels for safe browser processing. Try a smaller source file.");
    let { width, height } = resizedDimensions(bitmap.width, bitmap.height, settings.resize);
    const dimensionScale = Math.min(1, MAX_OUTPUT_SIDE / Math.max(width, height));
    width = Math.max(1, Math.round(width * dimensionScale));
    height = Math.max(1, Math.round(height * dimensionScale));
    let canvas = document.createElement("canvas");
    let targetMet: boolean | null = null;
    let resizedForTarget = false;

    const drawAt = (w: number, h: number) => {
      canvas.width = w;
      canvas.height = h;
      const context = canvas.getContext("2d", { alpha: settings.format !== "image/jpeg" && settings.format !== "image/bmp" && settings.format !== "image/gif" });
      if (!context) throw new Error("Canvas is not available in this browser.");
      if (settings.format === "image/jpeg" || settings.format === "image/bmp" || settings.format === "image/gif") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, w, h);
      }
      const resizeFit = settings.resize.fit;
      const exactBox = resizeFit !== undefined && settings.resize.mode === "dimensions" && settings.resize.maintainAspectRatio && !settings.resize.widthOnly;
      if (exactBox && resizeFit === "pad") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, w, h);
        const padScale = Math.min(w / bitmap.width, h / bitmap.height);
        const dw = bitmap.width * padScale;
        const dh = bitmap.height * padScale;
        context.drawImage(bitmap, (w - dw) / 2, (h - dh) / 2, dw, dh);
      } else if (exactBox && resizeFit === "cover") {
        const coverScale = Math.max(w / bitmap.width, h / bitmap.height);
        const sw = w / coverScale;
        const sh = h / coverScale;
        context.drawImage(bitmap, (bitmap.width - sw) / 2, (bitmap.height - sh) / 2, sw, sh, 0, 0, w, h);
      } else {
        context.drawImage(bitmap, 0, 0, w, h);
      }
    };

    if (settings.mode === "target") {
      const targetBytes = Math.max(5, settings.targetKB) * 1024;
      const minQuality = Math.max(0.28, Math.min(0.9, settings.minimumTargetQuality ?? 0.28));
      let scale = 1;
      let best: Blob | null = null;
      let bestWidth = width;
      let bestHeight = height;
      let fitScale = 0;
      let tooLargeScale = 1;
      let hasTooLargeBound = false;
      const minimumScale = Math.min(1, MIN_TARGET_SIDE / Math.max(width, height));
      for (let pass = 0; pass < 24; pass += 1) {
        const candidateWidth = Math.max(1, Math.round(width * scale));
        const candidateHeight = Math.max(1, Math.round(height * scale));
        drawAt(candidateWidth, candidateHeight);
        const minimumBlob = await canvasBlob(canvas, settings.format, minQuality);
        if (minimumBlob.size <= targetBytes) {
          best = minimumBlob;
          bestWidth = candidateWidth;
          bestHeight = candidateHeight;
          let low = minQuality;
          let high = 0.96;
          for (let search = 0; search < 8; search += 1) {
            const quality = (low + high) / 2;
            const encoded = await canvasBlob(canvas, settings.format, quality);
            if (encoded.size <= targetBytes) {
              best = encoded;
              low = quality;
            } else high = quality;
          }
          fitScale = scale;
          resizedForTarget = candidateWidth !== width || candidateHeight !== height;
          if (!hasTooLargeBound || tooLargeScale - fitScale <= 0.01) break;
          scale = (fitScale + tooLargeScale) / 2;
          continue;
        }

        tooLargeScale = scale;
        hasTooLargeBound = true;
        if (settings.preserveTargetDimensions || Math.max(candidateWidth, candidateHeight) <= MIN_TARGET_SIDE) {
          if (!best) {
            best = minimumBlob;
            bestWidth = candidateWidth;
            bestHeight = candidateHeight;
            targetMet = false;
          }
          break;
        }
        if (fitScale > 0) {
          if (tooLargeScale - fitScale <= 0.01) break;
          scale = (fitScale + tooLargeScale) / 2;
        } else {
          const sizeRatio = Math.sqrt(targetBytes / minimumBlob.size) * 0.9;
          scale = Math.max(minimumScale, scale * Math.min(0.9, Math.max(0.5, sizeRatio)));
        }
      }
      if (!best) throw new Error("Could not compress this image. Try a different format or a larger target.");
      if (targetMet !== false) targetMet = best.size <= targetBytes;
      return { blob: best, width: bestWidth, height: bestHeight, targetMet, resizedForTarget };
    }

    drawAt(width, height);
    const isLossy = settings.format !== "image/png" && settings.format !== "image/bmp";
    let quality = isLossy ? settings.quality / 100 : 1;
    let blob = await canvasBlob(canvas, settings.format, quality);
    let qualityAdjusted = false;
    const sameFormat = inputMime(file) === settings.format;

    // Avoid a quality-mode re-encode making an already-compressed source larger.
    // Lower quality only as far as the visible control allows, then keep the
    // original bytes if this exact-format image still cannot be made smaller.
    if (settings.mode === "quality" && isLossy && !settings.resize.enabled && sameFormat && blob.size >= file.size) {
      while (blob.size >= file.size && quality > 0.3) {
        quality = Math.max(0.3, quality - 0.08);
        blob = await canvasBlob(canvas, settings.format, quality);
        qualityAdjusted = true;
      }
      if (blob.size >= file.size) {
        return { blob: new Blob([file], { type: settings.format }), width, height, targetMet: null, resizedForTarget: false, qualityAdjusted: true, alreadyOptimized: true };
      }
    }
    return { blob, width, height, targetMet: null, resizedForTarget: false, qualityAdjusted };
  } finally {
    bitmap.close();
  }
}
