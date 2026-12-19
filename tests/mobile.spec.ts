import { test, expect } from "@playwright/test";
import path from "node:path";

const sampleImage = path.join(process.cwd(), "tests/fixtures/sample.png");
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("pixelforge-consent", "denied"); } catch { /* storage may be disabled */ } });
});

const viewports = [
  { width: 320, height: 700 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 844, height: 390 },
  { width: 932, height: 430 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

async function expectNoHorizontalOverflow(page: import("@playwright/test").Page) {
  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(widths.document, JSON.stringify(widths)).toBeLessThanOrEqual(widths.viewport);
  expect(widths.body, JSON.stringify(widths)).toBeLessThanOrEqual(widths.viewport);
}

test("responsive routes fit requested viewports without horizontal page overflow", async ({ browser }) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({ viewport: viewports[0], isMobile: true, hasTouch: true });
  const page = await context.newPage();
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    for (const route of ["/", "/pixel-art-editor", "/image-compressor", "/image-resizer", "/pdf-compressor"]) {
      const response = await page.goto(route);
      expect(response?.ok(), `${route} at ${viewport.width}x${viewport.height}`).toBeTruthy();
      await expectNoHorizontalOverflow(page);
    }
  }
  await context.close();
});

test("all image-tool modes stay visible and tappable on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/image-compressor");
  const tabs = page.getByRole("navigation", { name: "Image tools" });
  await expect(tabs).toBeVisible();
  for (const name of ["Image compressor", "Image resizer", "Image converter", "Image cropper", "Favicon maker", "Remove background"]) {
    const tab = page.getByRole("link", { name });
    await expect(tab).toBeVisible();
    const box = await tab.boundingBox();
    expect(box?.width).toBeGreaterThan(0);
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
  }
  await expectNoHorizontalOverflow(page);
});

test("touch-sized editor panels, file selection, pixel settings and export stay usable at 320px", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto("/pixel-art-editor");
  await page.locator("#pixel-upload-input").setInputFiles(sampleImage);
  await expect(page.getByRole("button", { name: "sample.png" })).toBeVisible();
  await page.getByRole("button", { name: "Pixels", exact: true }).click();
  const preview = page.getByLabel("Pixel art preview");
  await expect(preview).toHaveAttribute("width", "128");
  await page.getByRole("button", { name: /Settings/ }).click();
  const pixelSize = page.getByRole("slider", { name: "Pixel size" });
  await expect(pixelSize).toBeVisible();
  const before = await pixelSize.inputValue();
  await pixelSize.scrollIntoViewIfNeeded();
  const box = await pixelSize.boundingBox();
  expect(box).not.toBeNull();
  await page.touchscreen.tap(box!.x + 8, box!.y + box!.height / 2);
  await expect.poll(() => pixelSize.inputValue()).not.toBe(before);
  await page.getByRole("button", { name: /Exports/ }).click();
  await expect(page.getByRole("button", { name: /Download PNG/ })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await context.close();
});
