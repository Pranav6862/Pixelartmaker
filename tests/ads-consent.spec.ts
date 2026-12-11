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

test("declined consent and direct workspace routes do not load AdSense", async ({ page }) => {
  const scriptRequests: string[] = [];
  await page.route("https://pagead2.googlesyndication.com/**", async (route) => {
    scriptRequests.push(route.request().url());
    await route.fulfill({ contentType: "application/javascript", body: "" });
  });
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "Cookie preferences" })).toBeVisible();
  await page.getByRole("button", { name: "Decline" }).click();
  await page.goto("/dashboard");
  await expect(page.getByRole("dialog", { name: "Cookie preferences" })).toHaveCount(0);
  await expect(page.locator('script[src*="adsbygoogle.js"]')).toHaveCount(0);
  expect(scriptRequests).toHaveLength(0);
});
