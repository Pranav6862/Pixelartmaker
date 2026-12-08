// Manual ad-slot configuration. These placements require the master switch,
// a client and slot ID, and the visitor's saved advertising preference.
// AdSense Auto ads are initialized separately by AdScripts in the root layout.

export type AdSlotEnv = "LANDING" | "GUIDE" | "STUDIO";

export type AdPlacement =
  | "home.mid"          // home page, between How-it-works and FAQ
  | "land.mid"          // tool landing pages, mid-article break
  | "guide.mid"         // guide articles, mid-article reading break
  | "studio.sidebar-left"; // editor, left sidebar below ControlPanel (desktop)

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

export const AD_PLACEMENTS: Record<AdPlacement, AdPlacementConfig> = {
  "home.mid": { slotEnv: "LANDING", variant: "banner", reserve: 120, enabled: true },
  "land.mid": { slotEnv: "GUIDE", variant: "banner", reserve: 120, enabled: true },
  "guide.mid": { slotEnv: "GUIDE", variant: "banner", reserve: 120, enabled: true },
  // Disabled until the slot is relocated below the workspace: a slot beside the
  // control column risks accidental clicks and competes with the editing flow.
  "studio.sidebar-left": { slotEnv: "STUDIO", variant: "sidebar", reserve: 250, enabled: false },
};

export function adSlotId(slotEnv: AdSlotEnv): string | undefined {
  if (slotEnv === "LANDING") return process.env.NEXT_PUBLIC_ADSENSE_SLOT_LANDING;
  if (slotEnv === "GUIDE") return process.env.NEXT_PUBLIC_ADSENSE_SLOT_GUIDE;
  return process.env.NEXT_PUBLIC_ADSENSE_SLOT_STUDIO;
}

export function adsConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT && ADS_ENABLED);
}

export function analyticsConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GA4_ID);
}

export function insightsConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_CF_BEACON_TOKEN);
}
