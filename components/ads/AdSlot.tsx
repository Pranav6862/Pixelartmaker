"use client";

import { useEffect } from "react";
import Script from "next/script";

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

export default function AdSlot({ placement, variant = "banner" }: { placement: "landing" | "guide" | "studio"; variant?: "banner" | "sidebar" }) {
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const slot = placement === "landing"
    ? process.env.NEXT_PUBLIC_ADSENSE_SLOT_LANDING
    : placement === "guide"
      ? process.env.NEXT_PUBLIC_ADSENSE_SLOT_GUIDE
      : process.env.NEXT_PUBLIC_ADSENSE_SLOT_STUDIO;
  const consentReady = process.env.NEXT_PUBLIC_ADSENSE_CONSENT_READY === "true";

  useEffect(() => {
    if (!client || !slot || !consentReady) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense can report a duplicate-fill error during fast development refreshes.
    }
  }, [client, slot, consentReady]);

  // Ads stay disabled until the publisher has approved the site and connected the required consent platform.
  if (!client || !slot || !consentReady) return null;

  return (
    <div className={variant === "sidebar" ? "px-1 py-2" : "mx-auto my-8 min-h-[90px] max-w-5xl px-4"} aria-label="Advertisement">
      <p className="mb-2 text-center text-[10px] uppercase tracking-widest text-muted-foreground">Advertisement</p>
      <ins
        className="adsbygoogle"
        style={{ display: "block", minHeight: 90 }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
      <Script
        id="google-adsense-script"
        async
        strategy="afterInteractive"
        crossOrigin="anonymous"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`}
      />
    </div>
  );
}
