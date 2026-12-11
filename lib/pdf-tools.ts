import { PDFDocument, PageSizes } from "pdf-lib";

export type PdfPageSize = "fit" | "a4" | "letter";
export type PdfOrientation = "auto" | "portrait" | "landscape";
export type PdfRenderFormat = "image/jpeg" | "image/png";

function makePdfBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: "application/pdf" });
}

const PAGE_SIZE: Record<Exclude<PdfPageSize, "fit">, [number, number]> = {
  a4: PageSizes.A4,
  letter: PageSizes.Letter,
};

function safeBaseName(name: string): string {
  return name.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]/g, "-") || "document";
}

function parsePageRanges(input: string, count: number): number[] {
  const selected = new Set<number>();
  for (const part of input.split(",").map((piece) => piece.trim()).filter(Boolean)) {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
    if (!match) throw new Error(`Invalid page range “${part}”. Use values such as 1, 3-5.`);
    const start = Number(match[1]);
    const end = Number(match[2] ?? match[1]);
    if (start < 1 || end < start || end > count) throw new Error(`Page range ${part} is outside this PDF. It has ${count} pages.`);
    for (let page = start; page <= end; page += 1) selected.add(page - 1);
  }
  const pages = [...selected].sort((a, b) => a - b);
  if (!pages.length) throw new Error("Enter at least one page number or range.");
  return pages;
}

export async function imagesToPdf(files: File[], size: PdfPageSize, orientation: PdfOrientation): Promise<Blob> {
  if (!files.length) throw new Error("Choose at least one image.");
  const pdf = await PDFDocument.create();
  for (const file of files) {
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    const knownImageExtension = ["jpg", "jpeg", "png", "webp", "avif", "bmp"].includes(extension);
    const supportedImageMime = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/bmp"].includes(file.type);
    if (!supportedImageMime && !knownImageExtension) throw new Error(`${file.name} is not a supported image file. Use JPEG, PNG, WebP, AVIF, or BMP.`);
    const bytes = new Uint8Array(await file.arrayBuffer());
    let embedded;
    try {
      if (file.type === "image/jpeg" || extension === "jpg" || extension === "jpeg") embedded = await pdf.embedJpg(bytes);
      else if (file.type === "image/png" || extension === "png") embedded = await pdf.embedPng(bytes);
      else {
        const bitmap = await createImageBitmap(file);
        try {
          const canvas = document.createElement("canvas");
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Canvas is not available in this browser.");
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(bitmap, 0, 0);
          const converted = await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not prepare image for PDF.")), "image/jpeg", 0.92));
          embedded = await pdf.embedJpg(new Uint8Array(await converted.arrayBuffer()));
        } finally { bitmap.close(); }
      }
    } catch (error) {
      throw new Error(`Could not read ${file.name} as an image. ${error instanceof Error ? error.message : ""}`.trim());
    }
    let [pageWidth, pageHeight] = size === "fit" ? [embedded.width, embedded.height] : PAGE_SIZE[size];
    const landscape = orientation === "landscape" || (orientation === "auto" && embedded.width > embedded.height);
    if (size !== "fit" && ((landscape && pageWidth < pageHeight) || (!landscape && pageWidth > pageHeight))) [pageWidth, pageHeight] = [pageHeight, pageWidth];
    const page = pdf.addPage([pageWidth, pageHeight]);
    const scale = Math.min(pageWidth / embedded.width, pageHeight / embedded.height);
    const width = embedded.width * scale;
    const height = embedded.height * scale;
    page.drawImage(embedded, { x: (pageWidth - width) / 2, y: (pageHeight - height) / 2, width, height });
  }
  return makePdfBlob(await pdf.save());
}

export async function mergePdfs(files: File[]): Promise<Blob> {
  if (files.length < 2) throw new Error("Choose at least two PDFs to merge.");
  const output = await PDFDocument.create();
  for (const file of files) {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) throw new Error(`${file.name} is not a PDF.`);
    try {
      const source = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: false });
      const pages = await output.copyPages(source, source.getPageIndices());
      pages.forEach((page) => output.addPage(page));
    } catch {
      throw new Error(`Could not read ${file.name}. It may be damaged or password-protected.`);
    }
  }
  return makePdfBlob(await output.save());
}

export async function extractPdfPages(file: File, range: string): Promise<{ blob: Blob; name: string }> {
  let source: PDFDocument;
  try { source = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: false }); }
  catch { throw new Error("Could not read this PDF. It may be damaged or password-protected."); }
  const pages = parsePageRanges(range, source.getPageCount());
  const output = await PDFDocument.create();
  (await output.copyPages(source, pages)).forEach((page) => output.addPage(page));
  return { blob: makePdfBlob(await output.save()), name: `${safeBaseName(file.name)}-pages-${range.replace(/[^\d,-]/g, "") || "selected"}.pdf` };
}

export async function renderPdfPages(file: File, format: PdfRenderFormat, scale = 1.5): Promise<Array<{ blob: Blob; name: string }>> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const workerUrl = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url);
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
  pdfjs.GlobalWorkerOptions.workerSrc = `${basePath}${workerUrl.pathname}`;
  const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
  let pdfDoc: Awaited<typeof loadingTask.promise>;
  try { pdfDoc = await loadingTask.promise; }
  catch { throw new Error("Could not open this PDF. It may be damaged, encrypted, or unsupported."); }
  const outputs: Array<{ blob: Blob; name: string }> = [];
  try {
    if (pdfDoc.numPages > 40) throw new Error("This PDF has more than 40 pages. Render a smaller page selection to avoid using too much device memory.");
    let totalPixels = 0;
    for (let pageNumber = 1; pageNumber <= pdfDoc.numPages; pageNumber += 1) {
      const page = await pdfDoc.getPage(pageNumber);
      const viewport = page.getViewport({ scale });
      const pagePixels = Math.ceil(viewport.width) * Math.ceil(viewport.height);
      totalPixels += pagePixels;
      if (pagePixels > 12_000_000 || totalPixels > 48_000_000) throw new Error("This PDF would use too much memory to render safely. Try fewer or smaller pages.");
      const canvas = globalThis.document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const context = canvas.getContext("2d", { alpha: format === "image/png" });
      if (!context) throw new Error("Canvas is not available in this browser.");
      await page.render({ canvasContext: context, viewport, canvas } as never).promise;
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error(`Could not render PDF page ${pageNumber}.`)), format, format === "image/jpeg" ? 0.92 : undefined));
      outputs.push({ blob, name: `${safeBaseName(file.name)}-page-${String(pageNumber).padStart(3, "0")}.${format === "image/jpeg" ? "jpg" : "png"}` });
      page.cleanup();
    }
  } finally {
    await pdfDoc.destroy();
  }
  return outputs;
}

export function fileBaseName(name: string): string { return safeBaseName(name); }
