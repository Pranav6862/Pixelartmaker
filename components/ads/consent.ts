"use client";

import { useEffect, useState } from "react";

// Lightweight consent state for advertising and cookie-based analytics.
// The cookieless web-analytics beacon does not depend on this choice.

export type ConsentChoice = "granted" | "denied";

const KEY = "pixelforge-consent";
const EVENT = "pf:consent-changed";
export const OPEN_CONSENT_EVENT = "pf:consent-open";

export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}

export function readConsent(): ConsentChoice | null {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function writeConsent(choice: ConsentChoice) {
  try {
    window.localStorage.setItem(KEY, choice);
  } catch {
    // Storage blocked: the choice applies to this page view only.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useConsent(): ConsentChoice | null {
  const [choice, setChoice] = useState<ConsentChoice | null>(null);

  useEffect(() => {
    const sync = () => setChoice(readConsent());
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  return choice;
}
