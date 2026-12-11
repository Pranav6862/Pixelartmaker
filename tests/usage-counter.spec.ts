import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";

const sampleImage = path.join(process.cwd(), "tests/fixtures/sample.png");
const endpoint = "http://127.0.0.1:8788/increment";

test("successful image batch sends one tool-only aggregate ping without delaying its result", async ({ page }) => {
  const requests: string[] = [];
  await page.route(endpoint, async (route) => {
    requests.push(route.request().postData() || "");
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    await route.fulfill({ status: 503, body: "unavailable" });
  });
  await page.goto("/image-compressor");
  expect(requests).toHaveLength(0);
  const bytes = await readFile(sampleImage);
  await page.getByLabel("Browse images to compress").setInputFiles([
    { name: "private-one.png", mimeType: "image/png", buffer: bytes },
    { name: "private-two.png", mimeType: "image/png", buffer: bytes },
  ]);
  expect(requests).toHaveLength(0);
  await page.locator("#compress-format").selectOption("image/png");
  await page.getByRole("button", { name: "Compress 2 images" }).click();
  await expect(page.getByRole("link", { name: "Download" })).toHaveCount(2, { timeout: 15_000 });
  expect(requests).toHaveLength(1);
  expect(requests[0]).toBe('{"tool":"image_compression"}');
  expect(requests[0]).not.toContain("private-one");
  expect(requests[0]).not.toContain("data:image");
});

test("failed image processing does not send a usage increment", async ({ page }) => {
  const requests: string[] = [];
  await page.route(endpoint, (route) => { requests.push(route.request().postData() || ""); return route.fulfill({ status: 204 }); });
  await page.goto("/image-compressor");
  await page.getByLabel("Browse images to compress").setInputFiles({ name: "bad.png", mimeType: "image/png", buffer: Buffer.from("not an image") });
  await page.locator("#compress-format").selectOption("image/png");
  await page.getByRole("button", { name: "Compress 1 image" }).click();
  await expect(page.getByText("This browser could not decode", { exact: false })).toBeVisible({ timeout: 10_000 });
  expect(requests).toHaveLength(0);
});
