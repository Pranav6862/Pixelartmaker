/**
 * The guide registry, so the hub, the sitemap-style listings and the
 * "keep going" block on each guide all describe the same eleven articles.
 *
 * Adding a guide means adding one entry here, one page under app/guides/, and
 * one line in app/sitemap.ts.
 */

export type Guide = {
  slug: string;
  href: string;
  category: string;
  title: string;
  description: string;
};

export const guides: Guide[] = [
  { slug: "draw-animate-or-convert", href: "/guides/draw-animate-or-convert", category: "Getting started", title: "Draw, animate, or convert?", description: "Which pixel art approach fits your project — and what image conversion can and cannot do." },
  { slug: "photo-to-pixel-art", href: "/guides/photo-to-pixel-art", category: "Getting started", title: "How to turn a photo into pixel art", description: "Choose a source image, tune pixel size, reduce colors and decide whether dithering helps." },
  { slug: "pixel-art-color-palettes", href: "/guides/pixel-art-color-palettes", category: "Color", title: "Choosing a color palette for pixel art", description: "Learn how limited palettes create hierarchy, contrast and a cohesive retro look." },
  { slug: "floyd-steinberg-dithering", href: "/guides/floyd-steinberg-dithering", category: "Technique", title: "Floyd–Steinberg dithering, explained", description: "Understand error diffusion, when it can improve a gradient and when to leave it off." },
  { slug: "pixel-art-export-sizes", href: "/guides/pixel-art-export-sizes", category: "Exporting", title: "Pixel art export sizes and formats", description: "Compare PNG, transparent PNG, SVG, code and the four-palette comparison sheet." },
  { slug: "fix-muddy-pixel-art", href: "/guides/fix-muddy-pixel-art", category: "Troubleshooting", title: "Fix muddy pixel art", description: "Why conversions lose clarity and the fix order that restores crisp, readable blocks." },
  { slug: "image-to-3d-voxel-stl-glb", href: "/guides/image-to-3d-voxel-stl-glb", category: "3D exporting", title: "Convert an image to a 3D voxel model", description: "Turn a converted image into a rotatable block-style model and choose GLB, OBJ or STL for your next tool." },
  { slug: "photo-to-minecraft-pixel-art-obj", href: "/guides/photo-to-minecraft-pixel-art-obj", category: "Game-art workflow", title: "Photo to Minecraft-style pixel art and OBJ", description: "Create a block-art reference and OBJ mesh, with clear notes on what the export does and does not generate." },
  { slug: "image-to-css-pixel-art-generator", href: "/guides/image-to-css-pixel-art-generator", category: "Web exporting", title: "Image to CSS pixel art generator", description: "Create a CSS snippet for displaying a converted pixel-art image on the web." },
  { slug: "photo-and-signature-size", href: "/guides/photo-and-signature-size", category: "Files & forms", title: "Photo and signature size for online applications", description: "Common size rules for application forms, and a crop–compress–check workflow that avoids rejections." },
  { slug: "compress-image-for-forms", href: "/guides/compress-image-for-forms", category: "Files & forms", title: "How to compress an image for an online form", description: "Fit a photo into a form's KB limit with target-size compression — and fix the errors that block uploads." },
];

/** Tools worth surfacing next to a guide, with copy short enough to fit a card. */
export const relatedTools: Record<string, { title: string; description: string }> = {
  "/pixel-art-editor": { title: "Pixel art editor", description: "Try the controls this guide describes on your own image." },
  "/image-cropper": { title: "Image cropper", description: "Crop to the exact dimensions a form asks for." },
  "/image-compressor": { title: "Image compressor", description: "Compress to a target size without uploading." },
  "/compress-image-to-100kb": { title: "Compress to 100KB", description: "One click, target already set to the common form limit." },
};

/**
 * Hand-picked successors rather than "three newest": the point is that a
 * reader who finishes one guide has somewhere relevant to go, and that no
 * guide depends solely on the hub for an incoming link.
 */
export const relatedTo: Record<string, string[]> = {
  "draw-animate-or-convert": ["/guides/photo-to-pixel-art", "/guides/pixel-art-color-palettes", "/pixel-art-editor"],
  "photo-to-pixel-art": ["/guides/pixel-art-color-palettes", "/guides/floyd-steinberg-dithering", "/guides/pixel-art-export-sizes"],
  "pixel-art-color-palettes": ["/guides/floyd-steinberg-dithering", "/guides/fix-muddy-pixel-art", "/guides/photo-to-pixel-art"],
  "floyd-steinberg-dithering": ["/guides/fix-muddy-pixel-art", "/guides/pixel-art-color-palettes", "/guides/photo-to-pixel-art"],
  "pixel-art-export-sizes": ["/guides/image-to-css-pixel-art-generator", "/guides/image-to-3d-voxel-stl-glb", "/guides/photo-to-minecraft-pixel-art-obj"],
  "fix-muddy-pixel-art": ["/guides/floyd-steinberg-dithering", "/guides/photo-to-pixel-art", "/guides/pixel-art-color-palettes"],
  "image-to-3d-voxel-stl-glb": ["/guides/photo-to-minecraft-pixel-art-obj", "/guides/pixel-art-export-sizes", "/guides/image-to-css-pixel-art-generator"],
  "photo-to-minecraft-pixel-art-obj": ["/guides/image-to-3d-voxel-stl-glb", "/guides/pixel-art-color-palettes", "/guides/pixel-art-export-sizes"],
  "image-to-css-pixel-art-generator": ["/guides/pixel-art-export-sizes", "/guides/image-to-3d-voxel-stl-glb", "/guides/photo-to-pixel-art"],
  "photo-and-signature-size": ["/guides/compress-image-for-forms", "/image-cropper", "/image-compressor"],
  "compress-image-for-forms": ["/guides/photo-and-signature-size", "/compress-image-to-100kb", "/image-compressor"],
};

export type RelatedCard = {
  href: string;
  title: string;
  description: string;
  kind: "Guide" | "Tool";
};

/** Resolves the hrefs above into cards the component can render. */
export function relatedCardsFor(slug: string): RelatedCard[] {
  return (relatedTo[slug] ?? []).flatMap((href): RelatedCard[] => {
    const guide = guides.find((candidate) => candidate.href === href);
    if (guide) {
      return [{ href, title: guide.title, description: guide.description, kind: "Guide" as const }];
    }
    const tool = relatedTools[href];
    return tool ? [{ href, ...tool, kind: "Tool" as const }] : [];
  });
}
