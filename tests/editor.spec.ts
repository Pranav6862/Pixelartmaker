import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";

const sampleImage = path.join(process.cwd(), "tests/fixtures/sample.png");

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("pixelforge-consent", "denied"); } catch { /* storage may be disabled */ } });
});

test("landing page has working navigation and the SEO copy", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Image to Pixel Art Converter/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("pixel art and 3D");
  await expect(page.getByRole("link", { name: /Start Forging/ })).toHaveAttribute("href", "/dashboard");
  await expect(page.getByRole("link", { name: "Privacy", exact: true })).toHaveAttribute("href", "/privacy");
});

test("upload, process, compare, undo and export a project", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/dashboard");
  await page.locator("#pixel-upload-input").setInputFiles(sampleImage);

  await expect(page.getByRole("button", { name: "sample.png" })).toBeVisible();
  await page.getByRole("button", { name: "Pixels", exact: true }).click();
  const preview = page.getByLabel("Pixel art preview");
  await expect(preview).toHaveAttribute("width", "128");
  await expect(preview).toHaveAttribute("height", "96");
  const transparentCorner = await preview.evaluate((canvas: HTMLCanvasElement) => canvas.getContext("2d")!.getImageData(0, 0, 1, 1).data[3]);
  expect(transparentCorner).toBe(0);

  const gameBoy = page.getByRole("button", { name: "Game Boy", exact: true });
  await gameBoy.click();
  await expect(gameBoy).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("radio", { name: "Pattern" }).click();
  await expect(page.getByRole("radio", { name: "Pattern" })).toHaveAttribute("aria-checked", "true");

  await page.getByRole("button", { name: "Compare" }).click();
  await expect(page.getByRole("img", { name: "Original uploaded image" })).toBeVisible();
  await expect(page.getByLabel("Pixel art result")).toBeVisible();

  // Let the settings commit settle, then verify keyboard history restores it.
  await page.waitForTimeout(160);
  await page.keyboard.press("Control+z");
  await expect(page.getByRole("radio", { name: "Pattern" })).toHaveAttribute("aria-checked", "false");
  await page.keyboard.press("Control+Shift+z");
  await expect(page.getByRole("radio", { name: "Pattern" })).toHaveAttribute("aria-checked", "true");

  const pngDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Download PNG/ }).click();
  const pngDownload = await pngDownloadPromise;
  const pngPath = testInfo.outputPath("pixel-art.png");
  await pngDownload.saveAs(pngPath);
  const png = await readFile(pngPath);
  expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  expect(png.readUInt32BE(16)).toBe(128);
  expect(png.readUInt32BE(20)).toBe(96);

  const sheetDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Palette sheet/ }).click();
  const sheetDownload = await sheetDownloadPromise;
  const sheetPath = testInfo.outputPath("palette-sheet.png");
  await sheetDownload.saveAs(sheetPath);
  const sheet = await readFile(sheetPath);
  expect(sheet.readUInt32BE(16)).toBe(256);
  expect(sheet.readUInt32BE(20)).toBe(192);

  const svgDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /SVG artwork/ }).click();
  const svgDownload = await svgDownloadPromise;
  const svgPath = testInfo.outputPath("pixel-art.svg");
  await svgDownload.saveAs(svgPath);
  expect((await readFile(svgPath, "utf8")).includes("<svg")).toBe(true);

  await page.getByRole("button", { name: "Code" }).click();
  await page.getByLabel("Generate for").selectOption("python");
  await expect(page.locator("pre code")).toContainText("Pillow");
  const codeDownloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  const codeDownload = await codeDownloadPromise;
  expect(codeDownload.suggestedFilename()).toMatch(/\.py$/);

  const savePromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Save project/ }).click();
  const projectDownload = await savePromise;
  expect(projectDownload.suggestedFilename()).toMatch(/\.pixelforge\.json$/);
  const projectPath = testInfo.outputPath("saved.pixelforge.json");
  await projectDownload.saveAs(projectPath);
  await page.locator('input[accept=".pixelforge.json,application/json"]').setInputFiles(projectPath);
  await expect(page.getByText("Pixel Art Maker project opened.")).toBeVisible();
});

test("3D renderer survives switching between pixel blocks and smooth solid", async ({ page }) => {
  await page.goto("/dashboard");
  await page.locator("#pixel-upload-input").setInputFiles(sampleImage);
  await expect(page.getByRole("button", { name: "sample.png" })).toBeVisible();

  await page.getByRole("button", { name: "3D", exact: true }).click();
  const canvas = page.getByLabel("3D pixel art preview");
  await expect(canvas).toBeVisible();
  const webglAvailable = await canvas.evaluate((element) => {
    const canvasElement = element as HTMLCanvasElement;
    const gl = canvasElement.getContext("webgl2") || canvasElement.getContext("webgl");
    return Boolean(gl && !gl.isContextLost());
  });
  test.skip(!webglAvailable, "WebGL is unavailable in this browser environment");

  const pixelBlocks = page.getByRole("button", { name: "Pixel blocks" });
  const smoothSolid = page.getByRole("button", { name: "Smooth solid" });
  await pixelBlocks.click();
  await expect(pixelBlocks).toHaveAttribute("aria-pressed", "true");
  await smoothSolid.click();
  await expect(smoothSolid).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => canvas.evaluate((element) => {
    const canvasElement = element as HTMLCanvasElement;
    const gl = canvasElement.getContext("webgl2") || canvasElement.getContext("webgl");
    return Boolean(gl && !gl.isContextLost() && gl.drawingBufferWidth > 0 && gl.drawingBufferHeight > 0);
  })).toBe(true);
});

test("theme toggle and mobile editor controls are usable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: /Settings/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Exports/ })).toHaveCount(0);
  await page.locator("#pixel-upload-input").setInputFiles(sampleImage);
  await expect(page.getByRole("button", { name: /Settings/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Exports/ })).toBeVisible();
});


test("drop zone accepts an image and gives feedback for unsupported files", async ({ page }) => {
  await page.goto("/dashboard");
  const bytes = [...await readFile(sampleImage)];
  await page.locator('section[aria-label="Image preview workspace"]').evaluate((section, fileBytes) => {
    const file = new File([new Uint8Array(fileBytes)], "dropped.png", { type: "image/png" });
    const transfer = new DataTransfer();
    transfer.items.add(file);
    section.dispatchEvent(new DragEvent("dragenter", { bubbles: true, cancelable: true, dataTransfer: transfer }));
    section.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: transfer }));
    section.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer }));
  }, bytes);
  await expect(page.getByRole("button", { name: "dropped.png" })).toBeVisible();
  await page.getByRole("button", { name: "Pixels", exact: true }).click();
  await expect(page.getByLabel("Pixel art preview")).toHaveAttribute("width", "128");

  await page.locator("#pixel-upload-input").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("not an image") });
  await expect(page.locator('[role="alert"]:not(#__next-route-announcer__)')).toContainText("Please choose an image");
});
