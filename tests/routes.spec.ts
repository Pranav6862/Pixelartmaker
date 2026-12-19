import { test, expect } from "@playwright/test";

const htmlRoutes = [
  "/", "/3d-pixel-art", "/about", "/contact", "/pixel-art-editor", "/dashboard", "/guides",
  "/guides/draw-animate-or-convert", "/guides/fix-muddy-pixel-art",
  "/guides/floyd-steinberg-dithering", "/guides/image-to-3d-voxel-stl-glb",
  "/guides/image-to-css-pixel-art-generator", "/guides/photo-to-minecraft-pixel-art-obj",
  "/guides/photo-to-pixel-art", "/guides/pixel-art-color-palettes", "/guides/pixel-art-export-sizes",
  "/image-compressor", "/image-resizer", "/image-converter", "/image-cropper", "/favicon-maker", "/background-remover", "/pdf-compressor", "/privacy", "/terms", "/tools/image-compressor",
];

const metadataRoutes = ["/ads.txt", "/icon.svg", "/manifest.webmanifest", "/open-graph.png", "/robots.txt", "/sitemap.xml"];

test("image tools header exposes the image and PDF workspaces", async ({ page }) => {
  await page.goto("/image-compressor");
  const mainNav = page.getByRole("navigation", { name: "Main navigation" });
  const headerBounds = await page.locator("header").first().boundingBox();
  const categoryTabs = page.getByRole("tablist", { name: "Converter categories" });
  const tabBounds = await categoryTabs.boundingBox();
  expect(headerBounds).not.toBeNull();
  expect(tabBounds).not.toBeNull();
  expect(tabBounds!.y).toBeGreaterThanOrEqual(headerBounds!.y + headerBounds!.height);
  const toolsMenu = mainNav.locator("summary").filter({ hasText: "Image tools" });
  await expect(toolsMenu).toHaveClass(/text-accent-cyan/);
  await toolsMenu.click();
  await expect(mainNav.getByRole("link", { name: "Image Compressor" })).toBeVisible();
  await expect(mainNav.getByRole("link", { name: "Image Resizer" })).toBeVisible();
  await mainNav.getByRole("link", { name: "PDF tools" }).click();
  await expect(page).toHaveURL(/\/pdf-compressor$/);
  await expect(mainNav.locator("details")).toHaveJSProperty("open", false);
  await expect(page.getByRole("tab", { name: "PDF" })).toHaveAttribute("aria-selected", "true");
});

test("compressor page exposes server-rendered support content and hash links select related tools", async ({ page }) => {
  await page.goto("/image-compressor");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Image Compressor – Reduce Image Size Online");
  await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute("content", /Reduce JPEG, PNG, WebP/);
  await expect(page.getByRole("heading", { name: "Reduce image size without guessing", level: 2 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Compress images to a file-size limit", level: 2 })).toBeVisible();
  await expect(page.getByText(/50 KB, 100 KB, or 200 KB/)).toBeVisible();
  await expect(page.getByRole("link", { name: "image resizer" })).toHaveAttribute("href", "/image-resizer");
  await page.goto("/image-compressor#convert-tab");
  await expect(page.getByRole("link", { name: "Image converter" })).toHaveAttribute("aria-current", "page");
  await page.goto("/image-compressor#crop-tab");
  await expect(page.getByRole("link", { name: "Image cropper" })).toHaveAttribute("aria-current", "page");
});

test("image tool links navigate between dedicated routes and update the active tool", async ({ page }) => {
  await page.goto("/image-resizer");
  await expect(page.getByRole("link", { name: "Image resizer" })).toHaveAttribute("aria-current", "page");

  await page.getByRole("link", { name: "Image compressor" }).click();

  await expect(page).toHaveURL(/\/image-compressor$/);
  await expect(page).toHaveTitle("Image Compressor – Reduce Image Size Online | Pixel Art Maker");
  await expect(page.getByRole("link", { name: "Image compressor" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator("h1")).toHaveText("Reduce image file size");
});

test("pixel editor is indexable and listed in the sitemap", async ({ page }) => {
  await page.goto("/pixel-art-editor");
  await expect(page.locator('meta[name="robots"]')).not.toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/pixel-art-editor$/);

  const sitemap = await page.request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).toContain("/pixel-art-editor");
});

test("dedicated image-tool routes have unique metadata and one page H1", async ({ page }) => {
  const cases = [
    { path: "/image-compressor", title: "Image Compressor – Reduce Image Size Online", h1: "Reduce image file size", tab: "Image compressor" },
    { path: "/image-resizer", title: "Image Resizer – Resize Photos Online", h1: "Resize images online", tab: "Image resizer" },
    { path: "/image-converter", title: "Image Converter – Convert JPG, PNG, WebP & AVIF", h1: "Convert image formats", tab: "Image converter" },
    { path: "/image-cropper", title: "Image Cropper – Crop, Rotate & Flip Images Online", h1: "Crop images online", tab: "Image cropper" },
    { path: "/favicon-maker", title: "Favicon Generator – Create ICO and PNG Icons", h1: "Create favicons & app icons", tab: "Favicon maker" },
    { path: "/background-remover", title: "Background Remover – Make a Transparent PNG", h1: "Remove image background", tab: "Remove background" },
  ];
  for (const item of cases) {
    await page.goto(item.path);
    await expect(page).toHaveTitle(`${item.title} | Pixel Art Maker`);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveText(item.h1);
    await expect(page.getByRole("link", { name: item.tab })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: item.tab })).toHaveAttribute("href", item.path);
    await expect(page.getByRole("navigation", { name: "Image tools" })).toBeVisible();
  }
});

test("every implemented HTML and metadata route loads directly", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("pixelforge-consent", "denied"); } catch { /* storage may be disabled */ } });
  for (const route of htmlRoutes) {
    const response = await page.goto(route);
    expect(response?.status(), route).toBe(200);
    await expect(page).toHaveTitle(/.+/, { timeout: 10_000 });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    if (route !== "/pixel-art-editor" && route !== "/dashboard") await expect(page.locator("h1:visible").first(), route).toBeVisible();
  }
  for (const route of metadataRoutes) {
    const response = await page.request.get(route);
    expect(response.status(), route).toBe(200);
    expect(response.headers()["content-type"], route).toBeTruthy();
  }
});
