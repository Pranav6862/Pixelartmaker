"use client";

import { useState } from "react";

declare global {
  interface Window {
    googlefc?: { callbackQueue?: Array<() => void>; showRevocationMessage?: () => void };
  }
}

export default function ConsentPreferences() {
  const [unavailable, setUnavailable] = useState(false);

  function showConsentSettings() {
    const googlefc = window.googlefc;
    if (!googlefc) {
      setUnavailable(true);
      return;
    }
    googlefc.callbackQueue = googlefc.callbackQueue || [];
    googlefc.callbackQueue.push(() => googlefc.showRevocationMessage?.());
  }

  return (
    <div>
      <button
        type="button"
        onClick={showConsentSettings}
        className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-accent-cyan underline-offset-2 hover:underline"
      >
        Review advertising consent settings
      </button>
      {unavailable && <p role="status" className="mt-2 text-sm text-muted-foreground">Google consent settings are not currently available. The site operator must configure and publish the relevant message in AdSense.</p>}
    </div>
  );
}
