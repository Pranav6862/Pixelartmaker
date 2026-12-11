"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { AD_PLACEMENTS, adSlotId, adsAllowedOnRoute, adsConfigured, type AdPlacement } from "./ads-config";
import { useConsent } from "./consent";

// One labelled, space-reserved advertisement slot.
// Renders nothing unless ads are enabled and configured.

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

export default function AdSlot({ placement }: { placement: AdPlacement }) {
  const config = AD_PLACEMENTS[placement];
  const pathname = usePathname();
  const consent = useConsent();
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const slot = config ? adSlotId(config.slotEnv) : undefined;
  const ready = Boolean(config?.enabled && adsAllowedOnRoute(pathname) && adsConfigured() && consent === "granted" && client && slot);

  useEffect(() => {
    if (!ready) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense can report a duplicate-fill error during fast development refreshes.
    }
  }, [ready]);

  if (!ready || !config || !client || !slot) return null;

  const sidebar = config.variant === "sidebar";
  return (
    <div
      className={sidebar ? "px-1 py-2" : "mx-auto my-8 max-w-5xl px-4"}
      style={sidebar ? { minHeight: config.reserve } : { minHeight: config.reserve }}
      aria-label="Advertisement"
    >
      <p className="mb-2 text-center text-[10px] uppercase tracking-widest text-muted-foreground">Advertisement</p>
      <ins
        className="adsbygoogle"
        style={{ display: "block", minHeight: config.reserve - 24 }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}

// Kept for pages that want to know whether ads may appear at all.
export function adsActive() {
  return adsConfigured();
}
