import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";

const sampleImage = path.join(process.cwd(), "tests/fixtures/sample.png");

test("3D model downloads contain valid GLB, OBJ and binary STL data", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => { try { localStorage.setItem("pixelforge-consent", "denied"); } catch { /* storage may be disabled */ } });
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/pixel-art-editor");
  await page.locator("#pixel-upload-input").setInputFiles(sampleImage);
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await expect(page.getByLabel("3D pixel art preview")).toBeVisible({ timeout: 20_000 });

  const downloadMenu = page.getByRole("button", { name: "Download 3D" });
  await downloadMenu.click();
  let downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download .glb" }).click();
  let download = await downloadPromise;
  const glbPath = testInfo.outputPath("model.glb");
  await download.saveAs(glbPath);
  const glb = await readFile(glbPath);
  expect(glb.subarray(0, 4).toString()).toBe("glTF");
  expect(glb.readUInt32LE(4)).toBe(2);
  expect(glb.readUInt32LE(8)).toBe(glb.length);

  await downloadMenu.click();
  downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download .obj" }).click();
  download = await downloadPromise;
  const objPath = testInfo.outputPath("model.obj");
  await download.saveAs(objPath);
  const obj = await readFile(objPath, "utf8");
  expect(obj).toMatch(/^v\s/m);
  expect(obj).toMatch(/^f\s/m);

  await downloadMenu.click();
  downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download .stl" }).click();
  download = await downloadPromise;
  const stlPath = testInfo.outputPath("model.stl");
  await download.saveAs(stlPath);
  const stl = await readFile(stlPath);
  expect(stl.length).toBeGreaterThan(84);
  const triangles = stl.readUInt32LE(80);
  expect(stl.length).toBe(84 + triangles * 50);
});
