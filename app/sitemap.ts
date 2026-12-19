import type { MetadataRoute } from "next";

// Render at build time so metadata routes work with static export (GitHub Pages).
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  // Do not publish localhost/example URLs as canonical search-engine entries.
  if (!configuredUrl) return [];

  const pages = [
    "",
    "/3d-pixel-art",
    "/pixel-art-editor",
    "/image-compressor",
    "/image-resizer",
    "/image-converter",
    "/image-cropper",
    "/favicon-maker",
    "/background-remover",
    "/pdf-compressor",
    "/guides",
    "/guides/draw-animate-or-convert",
    "/guides/photo-to-pixel-art",
    "/guides/pixel-art-color-palettes",
    "/guides/floyd-steinberg-dithering",
    "/guides/fix-muddy-pixel-art",
    "/guides/pixel-art-export-sizes",
    "/guides/image-to-3d-voxel-stl-glb",
    "/guides/photo-to-minecraft-pixel-art-obj",
    "/guides/image-to-css-pixel-art-generator",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
  ];
  const now = new Date();
  return pages.map((path, index) => ({
    url: `${configuredUrl}${path}`,
    lastModified: now,
    changeFrequency: index === 0 ? "weekly" : "monthly",
    priority: index === 0 ? 1 : index < 3 ? 0.8 : 0.4,
  }));
}
