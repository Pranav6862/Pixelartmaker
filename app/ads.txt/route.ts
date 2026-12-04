import { NextResponse } from "next/server";

// Render at build time so the route works with static export (GitHub Pages and Cloudflare Pages).
export const dynamic = "force-static";

export async function GET() {
  // ads.txt authorizes a seller; it is not an ad request and does not depend on consent.
  // Prefer the dedicated public publisher ID, with the AdSense client ID as a fallback.
  const configuredId =
    process.env.ADSENSE_PUBLISHER_ID ||
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT ||
    "pub-3581278590246994"; // Public publisher ID also used by the AdSense verification meta tag.
  const publisherNumber = configuredId?.trim().replace(/^ca-/, "").replace(/^pub-/, "");

  // Keep the generated file empty rather than publishing malformed seller records.
  if (!publisherNumber || !/^\d{16}$/.test(publisherNumber)) {
    return new NextResponse("", {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const content = `google.com, pub-${publisherNumber}, DIRECT, f08c47fec0942fa0\n`;
  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
