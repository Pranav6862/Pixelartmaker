// Lightweight first-party product events. No image data, no personal data.
// Events reach GA4 only when an ID is configured and the visitor consented;
// in development they are echoed to the console for verification.

type EventDetails = Record<string, string | number | boolean>;

declare global {
  interface Window {
    gtag?: (command: string, target: string, params?: EventDetails) => void;
  }
}

export function trackEvent(event: string, details?: EventDetails) {
  if (typeof window === "undefined") return;
  if (process.env.NODE_ENV !== "production") {
    console.debug("[analytics]", event, details ?? {});
    return;
  }
  if (typeof window.gtag === "function") {
    window.gtag("event", event, details);
  }
}
