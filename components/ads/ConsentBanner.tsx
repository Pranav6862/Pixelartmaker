"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { OPEN_CONSENT_EVENT, useConsent, writeConsent } from "./consent";
import { adsAllowedOnRoute, analyticsConfigured, adsConfigured } from "./ads-config";

// Stores a browser-level choice for this site's advertising and analytics scripts.
// This lightweight control is not a certified CMP for regulated regions.
export default function ConsentBanner() {
  const consent = useConsent();
  const pathname = usePathname();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const needed = adsConfigured() || analyticsConfigured();

  useEffect(() => {
    const open = () => setSettingsOpen(true);
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  if (!needed || !adsAllowedOnRoute(pathname) || (consent !== null && !settingsOpen)) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed bottom-4 left-1/2 z-[70] w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border border-white/10 bg-charcoal-800 p-4 shadow-soft sm:bottom-6"
    >
      <p className="text-sm leading-relaxed text-accent-ivory">
        With your permission, this site loads the configured advertising and analytics scripts. Those providers may process
        browser, device, page, and interaction information and may use cookies or similar technologies. Your image is processed
        in your browser and is not intentionally sent to Google by the editor. Read our{" "}
        <Link href="/privacy" className="text-accent-cyan underline-offset-2 hover:underline">privacy policy</Link>. This choice is stored in this browser; it is not a regional certified CMP.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => { writeConsent("granted"); setSettingsOpen(false); }}
          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900 transition hover:brightness-110 active:scale-[0.98]"
        >
          Allow advertising
        </button>
        <button
          type="button"
          onClick={() => { writeConsent("denied"); setSettingsOpen(false); }}
          className="glass-btn inline-flex min-h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-muted-foreground transition hover:text-accent-ivory"
        >
          Decline
        </button>
      </div>
    </div>
  );
}
