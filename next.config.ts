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
};

export default nextConfig;
