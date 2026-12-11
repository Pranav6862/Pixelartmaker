"use client";

import { openConsentSettings } from "./consent";

export default function ConsentPreferences() {
  function showConsentSettings() {
    openConsentSettings();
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
