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
    const googlefc = window.googlefc || (window.googlefc = {});
    googlefc.callbackQueue = googlefc.callbackQueue || [];
    setUnavailable(false);

    let callbackHandled = false;
    const timeout = window.setTimeout(() => {
      if (!callbackHandled) setUnavailable(true);
    }, 3000);

    googlefc.callbackQueue.push(() => {
      callbackHandled = true;
      window.clearTimeout(timeout);
      if (typeof googlefc.showRevocationMessage === "function") {
        googlefc.showRevocationMessage();
      } else {
        setUnavailable(true);
      }
    });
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
      {unavailable && <p role="status" className="mt-2 text-sm text-muted-foreground">Google consent settings have not loaded. Try again shortly; if this continues, the CMP may not be published or active for this site in AdSense.</p>}
    </div>
  );
}
