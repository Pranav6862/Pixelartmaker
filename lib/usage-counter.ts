/** Fire-and-forget aggregate usage ping. Only a fixed tool ID is ever sent. */
export type UsageTool =
  | "pixel_art" | "pixel_art_3d" | "image_compression" | "image_resize"
  | "image_conversion" | "image_crop" | "favicon_generation"
  | "image_watermark" | "watermark_removal" | "qr_generation"
  | "pdf_conversion" | "pdf_compression" | "pdf_merge" | "pdf_extraction";

const allowedTools = new Set<UsageTool>([
  "pixel_art", "pixel_art_3d", "image_compression", "image_resize",
  "image_conversion", "image_crop", "favicon_generation",
  "image_watermark", "watermark_removal", "qr_generation", "pdf_conversion",
  "pdf_compression", "pdf_merge", "pdf_extraction",
]);

export function countUsage(tool: UsageTool): void {
  const endpoint = process.env.NEXT_PUBLIC_USAGE_COUNTER_URL;
  if (!endpoint || !allowedTools.has(tool) || typeof navigator === "undefined") return;
  try {
    void fetch(endpoint, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      cache: "no-store",
      headers: { "content-type": "text/plain;charset=UTF-8" },
      body: JSON.stringify({ tool }),
      keepalive: true,
    }).catch(() => { /* best effort; tool results never depend on analytics */ });
  } catch { /* synchronous browser/network errors are intentionally ignored */ }
}
