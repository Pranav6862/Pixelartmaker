import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  // Do not publish localhost/example URLs as canonical search-engine entries.
  if (!configuredUrl) return [];

  const pages = [
    "",
    "/guides",
    "/guides/photo-to-pixel-art",
    "/guides/pixel-art-color-palettes",
    "/guides/floyd-steinberg-dithering",
    "/guides/pixel-art-export-sizes",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
  ];
  return pages.map((path, index) => ({
    url: `${configuredUrl}${path}`,
    lastModified: new Date("2026-05-26T00:00:00.000Z"),
    changeFrequency: index === 0 ? "weekly" : "monthly",
    priority: index === 0 ? 1 : index < 3 ? 0.8 : 0.4,
  }));
}
