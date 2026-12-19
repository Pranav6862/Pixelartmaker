import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument } from "pdf-lib";

const sampleImage = path.join(process.cwd(), "tests/fixtures/sample.png");

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("pixelforge-consent", "denied"); } catch { /* storage may be disabled */ } });
});

test("image compressor processes a batch and downloads valid PNG outputs", async ({ page }, testInfo) => {
  await page.goto("/image-compressor");
  await expect(page.getByRole("tabpanel", { name: "Compress" }).getByText("Select images", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Output format")).toHaveCount(0);
  const input = page.getByLabel("Browse images to compress");
  const sampleBytes = await readFile(sampleImage);
  await input.setInputFiles([
    { name: "sample.png", mimeType: "image/png", buffer: sampleBytes },
    { name: "sample-copy.png", mimeType: "image/png", buffer: sampleBytes },
  ]);
  await expect(page.getByLabel("Output format")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Configure output" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Compress images" })).toHaveCount(0);
  await expect(page.getByText("Your files stay on your device. Originals are never changed.")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Reduce image file size" })).toBeVisible();
  const balancedPreset = page.getByRole("button", { name: /Balanced file size and detail, 75% quality/ });
  await balancedPreset.click();
  await expect(balancedPreset).toHaveAttribute("aria-pressed", "true");
  const reductionSlider = page.getByRole("slider", { name: "File size reduction" });
  await expect(reductionSlider).toHaveValue("75");
  await expect(reductionSlider).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("button", { name: /Smaller file size reduction, 90% quality/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Balanced file size and detail, 75% quality/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Larger file size reduction, 55% quality/ })).toBeVisible();
  await page.locator("#compress-format").selectOption("image/png");
  await page.getByRole("button", { name: "Compress 2 images" }).click();
  const downloads = page.getByRole("link", { name: "Download" });
  await expect(downloads).toHaveCount(2, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "4 Review and download" })).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await downloads.first().click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  const output = testInfo.outputPath("compressed.png");
  await download.saveAs(output);
  const bytes = await readFile(output);
  expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect(bytes.readUInt32BE(16)).toBe(128);
  expect(bytes.readUInt32BE(20)).toBe(96);
});

test("image compressor exposes a target size and activates target mode when edited", async ({ page }) => {
  await page.goto("/image-compressor");
  const input = page.getByLabel("Browse images to compress");
  const sampleBytes = await readFile(sampleImage);
  await input.setInputFiles({ name: "sample.png", mimeType: "image/png", buffer: sampleBytes });
  const target = page.getByRole("spinbutton", { name: "Target output size in kilobytes" });
  await expect(target).toBeVisible();
  await expect(target).toHaveValue("200");
  await target.fill("100");
  await expect(page.getByRole("checkbox", { name: /Apply target to each image/ })).toBeChecked();
  await expect(page.getByRole("button", { name: "100 KB" })).toBeVisible();
});

test("image converter emits a real BMP file", async ({ page }, testInfo) => {
  await page.goto("/image-compressor");
  await page.getByRole("link", { name: "Image converter" }).click();
  await page.getByLabel("Browse images to convert").setInputFiles(sampleImage);
  await page.locator("#convert-format").selectOption("image/bmp");
  await page.getByRole("button", { name: "Convert 1 image" }).click();
  const resultLink = page.getByRole("link", { name: "Download" });
  await expect(resultLink).toBeVisible({ timeout: 15_000 });
  const downloadPromise = page.waitForEvent("download");
  await resultLink.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.bmp$/);
  const outputPath = testInfo.outputPath("converted.bmp");
  await download.saveAs(outputPath);
  const output = await readFile(outputPath);
  expect(output.subarray(0, 2).toString()).toBe("BM");
  expect(output.readUInt32LE(2)).toBe(output.length);
  expect(output.readUInt32LE(18)).toBe(128);
  expect(output.readInt32LE(22)).toBe(96);
});

test("image converter creates a traced SVG rather than renaming raster data", async ({ page }, testInfo) => {
  await page.goto("/image-compressor");
  await page.getByRole("link", { name: "Image converter" }).click();
  await page.getByLabel("Browse images to convert").setInputFiles(sampleImage);
  await expect(page.getByText("Choose the format you need. Your original image stays unchanged; common inputs are detected automatically.")).toBeVisible();
  await page.getByLabel("Output format").selectOption("image/svg+xml");
  await page.getByRole("button", { name: "Convert 1 image" }).click();
  const resultLink = page.getByRole("link", { name: "Download" });
  await expect(resultLink).toBeVisible({ timeout: 15_000 });
  const downloadPromise = page.waitForEvent("download");
  await resultLink.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.svg$/);
  const svgPath = testInfo.outputPath("traced.svg");
  await download.saveAs(svgPath);
  const svg = await readFile(svgPath, "utf8");
  expect(svg).toMatch(/<svg[\\s>]/i);
  expect(svg).toMatch(/<path/i);
  expect(svg).not.toContain("data:image/png;base64");
});

test("image resizer honors a target maximum without changing requested dimensions", async ({ page }, testInfo) => {
  await page.goto("/image-resizer");
  await page.getByLabel("Browse images to resize").setInputFiles(sampleImage);
  await page.getByLabel("Resize by").selectOption("dimensions");
  await page.getByRole("checkbox", { name: /Lock aspect ratio/ }).uncheck();
  await page.getByLabel("Output width").fill("200");
  await page.getByLabel("Output height").fill("150");
  await page.getByLabel(/Target maximum file size/).fill("50");
  await page.getByLabel("Target file size unit").selectOption("KB");
  await page.locator("#resizer-format").selectOption("image/webp");
  await page.getByRole("button", { name: "Resize 1 image" }).click();
  await expect(page.getByText("200 × 150", { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Target met: output is within 50 KB.")).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download" }).click();
  const download = await downloadPromise;
  const outputPath = testInfo.outputPath("target-resized.webp");
  await download.saveAs(outputPath);
  const output = await readFile(outputPath);
  expect(output.byteLength).toBeLessThanOrEqual(50 * 1024);
  expect(output.subarray(8, 12).toString()).toBe("WEBP");
});

test("image resizer and cropper export valid PNG dimensions", async ({ page }, testInfo) => {
  await page.goto("/image-resizer");
  await page.getByLabel("Browse images to resize").setInputFiles(sampleImage);
  await expect(page.getByLabel("Add more images to resize")).toBeVisible();
  await expect(page.getByRole("button", { name: "Resize 1 image" })).toBeVisible();
  const resizeBy = page.getByLabel("Resize by");
  await expect(resizeBy).toHaveValue("percent");
  await resizeBy.selectOption("dimensions");
  const maxWidth = page.getByLabel("Max width");
  await maxWidth.fill("6000");
  await expect(maxWidth).toHaveValue("4096");
  await maxWidth.fill("64");
  await page.getByLabel("Max height").fill("48");
  await page.locator("#resizer-format").selectOption("image/png");
  await page.getByRole("button", { name: "Resize 1 image" }).click();
  await expect(page.getByText("64 × 48", { exact: true })).toBeVisible();
  const resized = page.getByRole("link", { name: "Download" });
  await expect(resized).toBeVisible({ timeout: 15_000 });
  const resizeDownloadPromise = page.waitForEvent("download");
  await resized.click();
  const resizeDownload = await resizeDownloadPromise;
  const resizedPath = testInfo.outputPath("resized.png");
  await resizeDownload.saveAs(resizedPath);
  const resizedBytes = await readFile(resizedPath);
  expect(resizedBytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect(resizedBytes.readUInt32BE(16)).toBe(64);
  expect(resizedBytes.readUInt32BE(20)).toBe(48);

  await page.getByRole("button", { name: "Clear files" }).click();
  await page.getByLabel("Browse images to resize").setInputFiles(sampleImage);
  await page.getByRole("checkbox", { name: /Lock aspect ratio/ }).uncheck();
  await page.getByLabel("Output width").fill("100");
  await page.getByLabel("Output height").fill("50");
  await page.getByRole("button", { name: "Resize 1 image" }).click();
  await expect(page.getByText("100 × 50", { exact: true })).toBeVisible();

  await page.goto("/image-compressor");
  await page.getByRole("link", { name: "Image cropper" }).click();
  await page.locator("#crop-panel input[type=file]").setInputFiles(sampleImage);
  await expect(page.getByText("1. Choose an image")).toBeVisible();
  await expect(page.getByText("2. Adjust the crop")).toBeVisible();
  await expect(page.getByText("3. Preview and download")).toBeVisible();
  const livePreview = page.getByAltText("Image selected for cropping");
  await expect(livePreview).toBeVisible();
  await page.getByRole("button", { name: "1:1" }).click();
  await expect(page.getByLabel("Crop width (px)")).toHaveValue("96");
  await expect(page.getByLabel("Left (px)")).toHaveValue("16");
  await page.getByRole("button", { name: "Original" }).click();
  await page.getByRole("button", { name: "Rotate right" }).click();
  await expect(livePreview).toHaveAttribute("style", /rotate\(90deg\)/);
  await page.getByRole("button", { name: "Flip horizontal" }).click();
  await expect(livePreview).toHaveAttribute("style", /scale\(-1, 1\)/);
  await page.getByRole("button", { name: "Flip horizontal" }).click();
  await page.getByRole("button", { name: "Rotate left" }).click();
  await page.getByLabel("Crop width (px)").fill("64");
  await page.getByRole("button", { name: "Apply crop" }).click();
  const cropped = page.getByRole("button", { name: /Download cropped PNG/ });
  await expect(cropped).toBeVisible();
  const cropDownloadPromise = page.waitForEvent("download");
  await cropped.click();
  const cropDownload = await cropDownloadPromise;
  const cropPath = testInfo.outputPath("cropped.png");
  await cropDownload.saveAs(cropPath);
  const cropBytes = await readFile(cropPath);
  expect(cropBytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect(cropBytes.readUInt32BE(16)).toBe(64);
  expect(cropBytes.readUInt32BE(20)).toBe(96);
});

test("background remover clears a flat border background and preserves the subject", async ({ page }) => {
  await page.goto("/background-remover");
  const dataUrl = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 100; canvas.height = 100;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "rgb(245, 245, 245)"; context.fillRect(0, 0, 100, 100);
    context.fillStyle = "rgb(220, 30, 40)"; context.fillRect(35, 25, 30, 50);
    return canvas.toDataURL("image/png");
  });
  const buffer = Buffer.from(dataUrl.split(",")[1], "base64");
  await page.locator("#background-panel input[type=file]").setInputFiles({ name: "subject.png", mimeType: "image/png", buffer });
  await page.getByRole("button", { name: "Remove background" }).click();
  const preview = page.getByAltText("Background-removed transparent PNG preview");
  await expect(preview).toBeVisible();
  const sampled = await preview.evaluate(async (image) => {
    const element = image as HTMLImageElement;
    await element.decode();
    const canvas = document.createElement("canvas"); canvas.width = element.naturalWidth; canvas.height = element.naturalHeight;
    const context = canvas.getContext("2d")!; context.drawImage(element, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    return { corner: pixels[3], background: pixels[(20 * canvas.width + 20) * 4 + 3], subject: pixels[(50 * canvas.width + 50) * 4 + 3] };
  });
  expect(sampled.corner).toBe(0);
  expect(sampled.background).toBe(0);
  expect(sampled.subject).toBe(255);
});

test("favicon ZIP contains PNGs and an ICO with a valid directory", async ({ page }, testInfo) => {
  await page.goto("/image-compressor");
  await page.getByRole("link", { name: "Favicon maker" }).click();
  await page.getByLabel("Choose logo or image").setInputFiles(sampleImage);
  await page.getByRole("button", { name: "Generate icon pack" }).click();
  await expect(page.getByRole("list", { name: "Generated icon size previews" }).getByRole("listitem")).toHaveCount(7);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download icon ZIP" }).click();
  const download = await downloadPromise;
  const archivePath = testInfo.outputPath("favicons.zip");
  await download.saveAs(archivePath);
  const JSZip = (await import("jszip")).default;
  const archive = await JSZip.loadAsync(await readFile(archivePath));
  const ico = new Uint8Array(await archive.file("favicon.ico")!.async("uint8array"));
  const view = new DataView(ico.buffer, ico.byteOffset, ico.byteLength);
  expect(view.getUint16(0, true)).toBe(0);
  expect(view.getUint16(2, true)).toBe(1);
  expect(view.getUint16(4, true)).toBe(4);
  expect(ico[6 + 3 * 16]).toBe(0);
  expect(ico[6 + 3 * 16 + 1]).toBe(0);
  expect(await archive.file("favicon-256x256.png")!.async("uint8array")).toBeTruthy();
  expect(await archive.file("favicon-512x512.png")!.async("uint8array")).toBeTruthy();
  const manifest = JSON.parse(await archive.file("site.webmanifest")!.async("text"));
  expect(manifest.icons).toHaveLength(2);
  expect(manifest.icons.map((icon: { src: string }) => icon.src)).toEqual(["favicon-192x192.png", "favicon-512x512.png"]);
});

test("PDF UI merges pages and extracts page ranges into valid PDFs", async ({ page }, testInfo) => {
  const first = await PDFDocument.create();
  first.addPage([200, 300]);
  const firstBytes = Buffer.from(await first.save());
  const second = await PDFDocument.create();
  second.addPage([400, 250]);
  const secondBytes = Buffer.from(await second.save());

  await page.goto("/pdf-compressor");
  await page.locator("#pdf-task").selectOption("merge");
  await page.getByLabel("Choose PDF files").setInputFiles([
    { name: "first.pdf", mimeType: "application/pdf", buffer: firstBytes },
    { name: "second.pdf", mimeType: "application/pdf", buffer: secondBytes },
  ]);
  await page.getByRole("button", { name: "Merge PDFs" }).click();
  const mergedSave = page.getByRole("link", { name: "Save" }).first();
  await expect(mergedSave).toBeVisible({ timeout: 15_000 });
  const mergedDownloadPromise = page.waitForEvent("download");
  await mergedSave.click();
  const mergedDownload = await mergedDownloadPromise;
  const mergedPath = testInfo.outputPath("merged.pdf");
  await mergedDownload.saveAs(mergedPath);
  const mergedBytes = await readFile(mergedPath);
  expect(mergedBytes.subarray(0, 5).toString()).toBe("%PDF-");
  expect((await PDFDocument.load(mergedBytes)).getPageCount()).toBe(2);

  await page.locator("#pdf-task").selectOption("split");
  await page.getByRole("button", { name: "Clear queue" }).click();
  await page.getByLabel("Choose PDF files").setInputFiles({ name: "two-pages.pdf", mimeType: "application/pdf", buffer: mergedBytes });
  await page.getByLabel("Pages or ranges").fill("2");
  await page.getByRole("button", { name: "Extract pages" }).click();
  const extractedSave = page.getByRole("link", { name: "Save" }).last();
  await expect(extractedSave).toBeVisible({ timeout: 15_000 });
  const extractedDownloadPromise = page.waitForEvent("download");
  await extractedSave.click();
  const extractedDownload = await extractedDownloadPromise;
  const extractedPath = testInfo.outputPath("extracted.pdf");
  await extractedDownload.saveAs(extractedPath);
  const extractedBytes = await readFile(extractedPath);
  expect(extractedBytes.subarray(0, 5).toString()).toBe("%PDF-");
  expect((await PDFDocument.load(extractedBytes)).getPageCount()).toBe(1);

  await page.getByRole("button", { name: "Clear queue" }).click();
  await page.locator("#pdf-task").selectOption("to-images");
  await page.locator("#pdf-render-format").selectOption("image/png");
  await page.getByLabel("Choose PDF files").setInputFiles({ name: "two-pages.pdf", mimeType: "application/pdf", buffer: mergedBytes });
  await page.getByRole("button", { name: "PDF to images" }).click();
  await expect(page.getByRole("link", { name: "Save" })).toHaveCount(2, { timeout: 20_000 });
  const imageDownloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Save" }).first().click();
  const imageDownload = await imageDownloadPromise;
  const renderedPath = testInfo.outputPath("pdf-page.png");
  await imageDownload.saveAs(renderedPath);
  const renderedBytes = await readFile(renderedPath);
  expect(renderedBytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect(renderedBytes.readUInt32BE(16)).toBeGreaterThan(0);
  expect(renderedBytes.readUInt32BE(20)).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Clear queue" }).click();
  await page.locator("#pdf-task").selectOption("compress");
  await page.getByLabel("Choose PDF files").setInputFiles({ name: "two-pages.pdf", mimeType: "application/pdf", buffer: mergedBytes });
  await page.getByRole("button", { name: "Compress PDFs" }).click();
  await expect(page.getByRole("link", { name: "Save" })).toBeVisible({ timeout: 30_000 });
  const optimizedPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Save" }).click();
  const optimizedDownload = await optimizedPromise;
  const optimizedPath = testInfo.outputPath("optimized.pdf");
  await optimizedDownload.saveAs(optimizedPath);
  const optimizedBytes = await readFile(optimizedPath);
  expect(optimizedBytes.subarray(0, 5).toString()).toBe("%PDF-");
  expect((await PDFDocument.load(optimizedBytes)).getPageCount()).toBe(2);

  await page.getByRole("button", { name: "Clear queue" }).click();
  await page.locator("#pdf-task").selectOption("images-to-pdf");
  await page.getByLabel("Choose images").setInputFiles(sampleImage);
  await page.getByRole("button", { name: "Images to PDF" }).click();
  await expect(page.getByRole("link", { name: "Save" })).toBeVisible({ timeout: 15_000 });
  const imagePdfPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Save" }).click();
  const imagePdfDownload = await imagePdfPromise;
  const imagePdfPath = testInfo.outputPath("image.pdf");
  await imagePdfDownload.saveAs(imagePdfPath);
  const imagePdfBytes = await readFile(imagePdfPath);
  expect(imagePdfBytes.subarray(0, 5).toString()).toBe("%PDF-");
  expect((await PDFDocument.load(imagePdfBytes)).getPageCount()).toBe(1);
});
