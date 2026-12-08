"use client";

declare global {
  interface Window {
    googlefc?: { callbackQueue?: Array<() => void>; showRevocationMessage?: () => void };
  }
}

export default function ConsentPreferences() {
  function showConsentSettings() {
    const googlefc = window.googlefc || (window.googlefc = {});
    googlefc.callbackQueue = googlefc.callbackQueue || [];
    googlefc.callbackQueue.push(() => window.googlefc?.showRevocationMessage?.());
  }

  return (
    <button
      type="button"
      onClick={showConsentSettings}
      className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-accent-cyan underline-offset-2 hover:underline"
    >
      Review advertising consent settings
    </button>
  );
}
