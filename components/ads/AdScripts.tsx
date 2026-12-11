"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { adsAllowedOnRoute, analyticsConfigured, adsConfigured, insightsConfigured } from "./ads-config";
import { useConsent } from "./consent";

// Load third-party scripts only on routes allowed by the ad policy and after consent.
export default function AdScripts() {
  const pathname = usePathname();
  const consent = useConsent();
  const allowedOnRoute = adsAllowedOnRoute(pathname);
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const ga4 = process.env.NEXT_PUBLIC_GA4_ID;
  const beacon = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN;
  const mayLoadConsentScripts = consent === "granted" && allowedOnRoute;


  return (
    <>
      {insightsConfigured() && allowedOnRoute && (
        <Script
          id="web-analytics-beacon"
          defer
          strategy="afterInteractive"
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon={JSON.stringify({ token: beacon })}
        />
      )}
      {adsConfigured() && mayLoadConsentScripts && client && (
        <Script
          id="google-adsense-script"
          async
          strategy="afterInteractive"
          crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`}
        />
      )}
      {analyticsConfigured() && mayLoadConsentScripts && ga4 && (
        <Script id="ga4-script" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`} />
      )}
    </>
  );
}
