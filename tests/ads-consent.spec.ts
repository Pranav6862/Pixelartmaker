import { test, expect } from "@playwright/test";

test("AdSense is blocked until consent and loads once after explicit grant", async ({ page }) => {
  const scriptRequests: string[] = [];
  await page.route("https://pagead2.googlesyndication.com/**", async (route) => {
    scriptRequests.push(route.request().url());
    await route.fulfill({ contentType: "application/javascript", body: "window.__adScriptTestLoaded = true;" });
  });
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "Cookie preferences" })).toBeVisible();
  await expect(page.locator('script[src*="adsbygoogle.js"]')).toHaveCount(0);
  await expect.poll(() => scriptRequests.length).toBe(0);

  await page.getByRole("button", { name: "Allow advertising" }).click();
  await expect.poll(() => scriptRequests.length).toBe(1);
  await expect(page.locator('script[src*="adsbygoogle.js"]')).toHaveCount(1);
  await expect(page.getByRole("dialog", { name: "Cookie preferences" })).toHaveCount(0);

  await page.goto("/guides");
  await expect.poll(() => scriptRequests.length).toBe(1);
  await expect(page.locator('script[src*="adsbygoogle.js"]')).toHaveCount(1);
});

test("image workspace ad is reserved below the tools after consent", async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("pixelforge-consent", "granted"); });
  await page.goto("/image-resizer");
  const ad = page.locator('[aria-label="Advertisement"]');
  await expect(ad).toBeVisible();
  const workspace = page.locator('section[aria-label="Image resizer"]');
  const workspaceBottom = await workspace.evaluate((element) => element.getBoundingClientRect().bottom + window.scrollY);
  const adTop = await ad.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
  expect(adTop).toBeGreaterThanOrEqual(workspaceBottom);
});

test("declined consent and excluded dashboard route do not load AdSense", async ({ page }) => {
  const scriptRequests: string[] = [];
  await page.route("https://pagead2.googlesyndication.com/**", async (route) => {
    scriptRequests.push(route.request().url());
    await route.fulfill({ contentType: "application/javascript", body: "" });
  });
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "Cookie preferences" })).toBeVisible();
  await page.getByRole("button", { name: "Decline" }).click();
  await page.goto("/pixel-art-editor");
  await expect(page.getByRole("dialog", { name: "Cookie preferences" })).toHaveCount(0);
  await expect(page.locator('script[src*="adsbygoogle.js"]')).toHaveCount(0);
  expect(scriptRequests).toHaveLength(0);
});
