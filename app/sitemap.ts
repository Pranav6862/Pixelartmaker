import type { MetadataRoute } from "next";

// Render at build time so metadata routes work with static export (GitHub Pages).
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  // Do not publish localhost/example URLs as canonical search-engine entries.
  if (!configuredUrl) return [];

  // Index-worthy routes only. About/contact/privacy/terms stay linked in the
  // footer for users and reviewers but do not belong in the sitemap.
  const pages = [
    "",
    "/3d-pixel-art",
    "/pixel-art-editor",
    "/image-compressor",
    "/image-resizer",
    "/photo-signature-resizer",
    "/image-converter",
    "/image-cropper",
    "/image-watermark",
    "/watermark-remover",
    "/favicon-maker",
    "/background-remover",
    "/pdf-compressor",
    "/qr-code-generator",
    "/video-compressor",
    "/compress-image-to-50kb",
    "/compress-image-to-100kb",
    "/compress-image-to-200kb",
    "/compress-image-to-500kb",
    "/heic-to-jpg",
    "/webp-to-png",
    "/jpg-to-png",
    "/png-to-jpg",
    "/png-to-webp",
    "/avif-to-jpg",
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
    "/guides/photo-and-signature-size",
    "/guides/compress-image-for-forms",
  ];

  // No <lastmod> and no changefreq/priority: search engines ignore the latter,
  // and a blanket build-time lastmod on every URL is noise they learn to
  // distrust. Emitting only the URL is the honest option.
  return pages.map((path) => ({ url: `${configuredUrl}${path}` }));
}
