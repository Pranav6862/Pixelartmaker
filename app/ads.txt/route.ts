import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const consentReady = process.env.NEXT_PUBLIC_ADSENSE_CONSENT_READY === "true";
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;

  // If ads are not enabled or consent is not ready, return a 404 to prevent indexing of empty ads.txt.
  if (!consentReady || !client) {
    return NextResponse.json({ error: "Ads disabled" }, { status: 404 });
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
