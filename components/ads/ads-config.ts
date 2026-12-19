// Manual ad-slot configuration. These placements require the master switch,
// a client and slot ID, and the visitor's saved advertising preference.
// AdSense Auto ads are initialized separately by AdScripts in the root layout.

export type AdSlotEnv = "LANDING" | "GUIDE" | "STUDIO" | "TOOL";

export type AdPlacement =
  | "home.mid"          // home page, between How-it-works and FAQ
  | "land.mid"          // tool landing pages, mid-article break
  | "guide.mid"         // guide articles, mid-article reading break
  | "studio.after-workspace" // editor, dedicated banner below the full workspace
  | "tool.after-workspace"; // image tools, banner below the complete workspace

export interface AdPlacementConfig {
  slotEnv: AdSlotEnv;
  variant: "banner" | "sidebar";
  reserve: number;
  enabled: boolean;
  note?: string;
}

// Placements deliberately NOT configured here (policy: accidental clicks, tool UX):
// - studio right sidebar beside the export/download panel (removed after review)
// - anything over the canvas, preview, upload zone, palettes, dropdowns or modals
// - any additional manually placed formats; Google controls Auto ads placement and eligibility

export const ADS_ENABLED = process.env.NEXT_PUBLIC_ADS_ENABLED === "true";

export const ADS_EXCLUDED_ROUTES = new Set([
  "/pdf-compressor",
  "/tools/image-compressor",
  "/pixel-art-editor",
  "/dashboard",
]);

export function adsAllowedOnRoute(pathname: string | null): boolean {
  return pathname !== null && !ADS_EXCLUDED_ROUTES.has(pathname);
}

export const AD_PLACEMENTS: Record<AdPlacement, AdPlacementConfig> = {
  "home.mid": { slotEnv: "LANDING", variant: "banner", reserve: 120, enabled: true },
  "land.mid": { slotEnv: "GUIDE", variant: "banner", reserve: 120, enabled: true },
  "guide.mid": { slotEnv: "GUIDE", variant: "banner", reserve: 120, enabled: true },
  // Reserved below the entire editor so it cannot overlap or push into controls.
  "studio.after-workspace": { slotEnv: "STUDIO", variant: "banner", reserve: 120, enabled: true },
  // Reserved after the whole image/PDF workspace; never placed beside controls.
  "tool.after-workspace": { slotEnv: "TOOL", variant: "banner", reserve: 120, enabled: true },
};

export function adSlotId(slotEnv: AdSlotEnv): string | undefined {
  if (slotEnv === "LANDING") return process.env.NEXT_PUBLIC_ADSENSE_SLOT_LANDING;
  if (slotEnv === "GUIDE") return process.env.NEXT_PUBLIC_ADSENSE_SLOT_GUIDE;
  if (slotEnv === "TOOL") return process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOOL;
  return process.env.NEXT_PUBLIC_ADSENSE_SLOT_STUDIO;
}

export function adsConfigured(): boolean {
  return Boolean(
    ADS_ENABLED &&
      process.env.NEXT_PUBLIC_ADSENSE_CLIENT &&
      process.env.NEXT_PUBLIC_ADSENSE_CONSENT_READY === "true",
  );
}

export function analyticsConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GA4_ID);
}

export function insightsConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_CF_BEACON_TOKEN);
}
