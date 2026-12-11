import { test, expect } from "@playwright/test";

const htmlRoutes = [
  "/", "/3d-pixel-art", "/about", "/contact", "/dashboard", "/guides",
  "/guides/draw-animate-or-convert", "/guides/fix-muddy-pixel-art",
  "/guides/floyd-steinberg-dithering", "/guides/image-to-3d-voxel-stl-glb",
  "/guides/image-to-css-pixel-art-generator", "/guides/photo-to-minecraft-pixel-art-obj",
  "/guides/photo-to-pixel-art", "/guides/pixel-art-color-palettes", "/guides/pixel-art-export-sizes",
  "/image-compressor", "/image-resizer", "/pdf-compressor", "/privacy", "/terms", "/tools/image-compressor",
];

const metadataRoutes = ["/ads.txt", "/icon.svg", "/manifest.webmanifest", "/open-graph.png", "/robots.txt", "/sitemap.xml"];

test("every implemented HTML and metadata route loads directly", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("pixelforge-consent", "denied"); } catch { /* storage may be disabled */ } });
  for (const route of htmlRoutes) {
    const response = await page.goto(route);
    expect(response?.status(), route).toBe(200);
    await expect(page).toHaveTitle(/.+/, { timeout: 10_000 });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    if (route !== "/dashboard") await expect(page.locator("h1:visible").first(), route).toBeVisible();
  }
  for (const route of metadataRoutes) {
    const response = await page.request.get(route);
    expect(response.status(), route).toBe(200);
    expect(response.headers()["content-type"], route).toBeTruthy();
  }
});
