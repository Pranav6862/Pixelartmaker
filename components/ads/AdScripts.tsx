import Script from "next/script";
import { analyticsConfigured, insightsConfigured } from "./ads-config";

// Google handles region-specific ad consent through its certified CMP when
// configured and published in the AdSense account. No homemade sitewide prompt.
export default function AdScripts() {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "ca-pub-3581278590246994";
  const ga4 = process.env.NEXT_PUBLIC_GA4_ID;
  const beacon = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN;

  return (
    <>
      {insightsConfigured() && (
        <Script
          id="web-analytics-beacon"
          defer
          strategy="afterInteractive"
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon={JSON.stringify({ token: beacon })}
        />
      )}
      {client && (
        <Script
          id="google-adsense-script"
          async
          strategy="afterInteractive"
          crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`}
        />
      )}
      {analyticsConfigured() && ga4 && (
        <Script id="ga4-script" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`} />
      )}
    </>
  );
}
