import { test, expect } from "@playwright/test";
import path from "node:path";

const sampleImage = path.join(process.cwd(), "tests/fixtures/sample.png");

test("mobile touch can enter and change the 3D editor without losing WebGL", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(() => { try { localStorage.setItem("pixelforge-consent", "denied"); } catch { /* storage may be disabled */ } });
  await page.goto("/pixel-art-editor");
  await page.locator("#pixel-upload-input").setInputFiles(sampleImage);
  await expect(page.getByRole("button", { name: "sample.png" })).toBeVisible();
  const mode3d = page.getByRole("button", { name: "3D", exact: true });
  await expect(mode3d).toBeEnabled();
  const modeBox = await mode3d.boundingBox();
  expect(modeBox).not.toBeNull();
  await page.touchscreen.tap(modeBox!.x + modeBox!.width / 2, modeBox!.y + modeBox!.height / 2);
  const canvas = page.getByLabel("3D pixel art preview");
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  await expectNoOverflow(page);

  const blocks = page.getByRole("button", { name: "Pixel blocks" });
  const box = await blocks.boundingBox();
  expect(box).not.toBeNull();
  await page.touchscreen.tap(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await expect(blocks).toHaveAttribute("aria-pressed", "true");
  const bounds = await canvas.boundingBox();
  expect(bounds).not.toBeNull();
  const session = await context.newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: bounds!.x + bounds!.width / 2, y: bounds!.y + bounds!.height / 2, id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
  await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: bounds!.x + bounds!.width / 2 + 30, y: bounds!.y + bounds!.height / 2 + 10, id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => canvas.evaluate((element) => {
    const gl = (element as HTMLCanvasElement).getContext("webgl2") || (element as HTMLCanvasElement).getContext("webgl");
    return Boolean(gl && !gl.isContextLost() && gl.drawingBufferWidth > 0 && gl.drawingBufferHeight > 0);
  })).toBe(true);
  await session.detach();
  await context.close();
});

async function expectNoOverflow(page: import("@playwright/test").Page) {
  const width = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth }));
  expect(width.document, JSON.stringify(width)).toBeLessThanOrEqual(width.viewport);
}
