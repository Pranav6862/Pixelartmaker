import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { extractPdfPages, imagesToPdf, mergePdfs } from "../lib/pdf-tools.ts";
import { createPdfCompressor } from "../lib/pdf-compress.ts";

const pngBytes = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/mN8AAAAASUVORK5CYII=", "base64"));
const image = new File([pngBytes], "sample.png", { type: "image/png" });
const created = await imagesToPdf([image, image], "a4", "auto");
assert.equal(created.type, "application/pdf");
assert.equal((await PDFDocument.load(await created.arrayBuffer())).getPageCount(), 2);
console.log("ok  images to multi-page PDF (MIME and pages verified)");

const onePagePdf = await PDFDocument.create();
onePagePdf.addPage([612, 792]);
const baseBytes = await onePagePdf.save();
const first = new File([baseBytes], "one.pdf", { type: "application/pdf" });
const second = new File([baseBytes], "two.pdf", { type: "application/pdf" });
const merged = await mergePdfs([first, second]);
assert.equal((await PDFDocument.load(await merged.arrayBuffer())).getPageCount(), 2);
console.log("ok  merge PDF inputs in selected order (page count verified)");

const selection = await extractPdfPages(first, "1");
assert.equal((await PDFDocument.load(await selection.blob.arrayBuffer())).getPageCount(), 1);
assert.equal(selection.blob.type, "application/pdf");
console.log("ok  extract selected page range");

await assert.rejects(() => extractPdfPages(first, "1-4"), /outside this PDF/);
await assert.rejects(() => mergePdfs([first]), /at least two PDFs/);
console.log("ok  invalid ranges and undersized merge batches return clear errors");

const compressor = await createPdfCompressor();
try {
  const compressed = await compressor.compress(first);
  assert.equal(compressed.blob.type, "application/pdf");
  assert.ok(compressed.outputBytes <= compressed.originalBytes, "never return a larger file as a compression result");
  if (!compressed.reduced) assert.deepEqual(new Uint8Array(await compressed.blob.arrayBuffer()), baseBytes);
  assert.equal((await PDFDocument.load(await compressed.blob.arrayBuffer())).getPageCount(), 1);
  console.log(`ok  lossless PDF optimize keeps valid output and never grows the returned file (${compressed.originalBytes} → ${compressed.outputBytes} bytes)`);
} finally { compressor.terminate(); }
