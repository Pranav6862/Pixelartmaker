"use client";

import Link from "next/link";
import { useConsent, writeConsent } from "./consent";
import { adsConfigured, analyticsConfigured } from "./ads-config";

// Asks once for advertising and analytics consent where those are configured.
// The choice is stored locally and controls whether ad and analytics scripts load.

export default function ConsentBanner() {
  const consent = useConsent();
  const needed = adsConfigured() || analyticsConfigured();

  if (!needed || consent !== null) return null;

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed bottom-4 left-1/2 z-[70] w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border border-white/10 bg-charcoal-800 p-4 shadow-soft sm:bottom-6"
    >
      <p className="text-sm leading-relaxed text-accent-ivory">
        Pixel Art Garden keeps your images on your device. With your permission, Google may use cookies to
        serve and measure advertising that supports the site. Read the{" "}
        <Link href="/privacy" className="text-accent-cyan underline-offset-2 hover:underline">privacy policy</Link>.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => writeConsent("granted")}
          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900 transition hover:brightness-110 active:scale-[0.98]"
        >
          Allow ads
        </button>
        <button
          type="button"
          onClick={() => writeConsent("denied")}
          className="glass-btn inline-flex min-h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-muted-foreground transition hover:text-accent-ivory"
        >
          No thanks
        </button>
      </div>
    </div>
  );
}
