import type { MetadataRoute } from "next";

// Render at build time so metadata routes work with static export (GitHub Pages).
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pixel Art Garden",
    short_name: "Pixel Art Garden",
    description:
      "Turn photos into pixel art in your browser. Your image stays on your device.",
    start_url: process.env.NEXT_PUBLIC_BASE_PATH || "/",
    display: "standalone",
    background_color: "#0b0f0e",
    theme_color: "#0b0f0e",
    icons: [
      { src: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/icons/pwa-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/icons/pwa-512.png`, sizes: "512x512", type: "image/png" },
      { src: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/icon.svg`, sizes: "any", type: "image/svg+xml" },
    ],
  };
}
