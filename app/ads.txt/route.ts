import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

// Render at build time so the route works with static export (GitHub Pages).
export const dynamic = "force-static";

export async function GET(request: NextRequest) {
  const consentReady = process.env.NEXT_PUBLIC_ADSENSE_CONSENT_READY === "true";
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;

  // Ads are off by default: serve an empty ads.txt (valid, contains no records).
  if (!consentReady || !client) {
    return new NextResponse("", { status: 200 });
  }

  // A minimal ads.txt that references the configured AdSense client.
  // Publishers should extend this file with other networks or direct sellers if needed.
  const content = `google.com, pub-${client.replace("pub-", "")}, DIRECT, f08c47fec0942fa0\n`;

  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/plain",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
