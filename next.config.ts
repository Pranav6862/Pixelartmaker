import type { NextConfig } from "next";

const sandboxId = process.env.E2B_SANDBOX_ID;
const nextConfig: NextConfig = {
  // Next 16 protects dev resources from cross-origin requests; allow the local and workspace preview hosts.
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "*.e2b.app",
    ...(sandboxId ? [`3000-${sandboxId}.e2b.app`] : []),
  ],
  // Keep the developer overlay out of the creative preview UI.
  devIndicators: false,
  // Static export for GitHub Pages: set NEXT_OUTPUT=export and
  // NEXT_PUBLIC_BASE_PATH=/Pixelartmaker when building for deployment.
  ...(process.env.NEXT_OUTPUT === "export" ? { output: "export" as const } : {}),
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
};

export default nextConfig;
