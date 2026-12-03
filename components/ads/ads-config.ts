// Central advertisement configuration.
// Ads render only when ALL of these hold: the master switch is on, the AdSense
// client and slot are configured, and the visitor granted consent.
// Flip enabled flags here to change density without touching any page code.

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
// - anchor/vignette formats and Auto Ads (reserved for later, measured experiments)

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
