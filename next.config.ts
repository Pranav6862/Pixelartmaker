import type { NextConfig } from "next";

const sandboxId = process.env.E2B_SANDBOX_ID;
const canonicalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || (process.env.NODE_ENV === "production" ? "https://pixelartmaker.pages.dev" : "");
const nextConfig: NextConfig = {
  // Use the verified public Pages URL for production metadata when the host has not overridden it.
  env: { NEXT_PUBLIC_SITE_URL: canonicalSiteUrl },
  // Next 16 protects dev resources from cross-origin requests; allow the local and workspace preview hosts.
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "*.e2b.app",
    ...(sandboxId ? [`3000-${sandboxId}.e2b.app`] : []),
  ],
  // Keep the developer overlay out of the creative preview UI.
  devIndicators: false,
  // Every build is a static export (Cloudflare Pages serves `out/` directly).
  // For the GitHub Pages fallback set NEXT_PUBLIC_BASE_PATH=/Pixelartmaker;
  // root-domain hosts (e.g. *.pages.dev) need no base path at all.
  output: "export" as const,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
};

export default nextConfig;
