"use client";

import Script from "next/script";
import { useConsent } from "./consent";
import { analyticsConfigured, insightsConfigured } from "./ads-config";

// Third-party measurement scripts live here once in the root layout, across all pages.
// AdSense Auto ads and GA4 load only after the visitor granted consent.
// The web-analytics beacon is cookieless and loads whenever it is configured.

export default function AdScripts() {
  const consent = useConsent();
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "ca-pub-3581278590246994";
  const ga4 = process.env.NEXT_PUBLIC_GA4_ID;
  const beacon = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN;
  const granted = consent === "granted";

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
      {granted && client && (
        <Script
          id="google-adsense-script"
          async
          strategy="afterInteractive"
          crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`}
        />
      )}
      {analyticsConfigured() && granted && ga4 && (
        <Script id="ga4-script" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`} />
      )}
    </>
  );
}
