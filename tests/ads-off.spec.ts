import { test, expect } from "@playwright/test";

test("granting a preference cannot enable ads when the master switch or IDs are unset", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("pixelforge-consent", "granted"); } catch { /* storage may be disabled */ } });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Cookie preferences" })).toHaveCount(0);
  await expect(page.locator('script[src*="adsbygoogle.js"]')).toHaveCount(0);
  await expect(page.locator('script[src*="googletagmanager.com"]')).toHaveCount(0);
  await expect(page.locator('[aria-label="Advertisement"]')).toHaveCount(0);

  await page.goto("/pixel-art-editor");
  await expect(page.getByRole("button", { name: "Choose File" })).toBeVisible();
  await expect(page.locator('script[src*="adsbygoogle.js"]')).toHaveCount(0);
});
