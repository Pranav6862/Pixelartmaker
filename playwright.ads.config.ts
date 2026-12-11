import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "ads-consent.spec.ts",
  fullyParallel: false,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? {
          executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
          args: process.env.PLAYWRIGHT_CHROMIUM_ARGS_JSON
            ? JSON.parse(process.env.PLAYWRIGHT_CHROMIUM_ARGS_JSON) as string[]
            : undefined,
        }
      : undefined,
  },
  webServer: {
    command: "NEXT_PUBLIC_ADS_ENABLED=true NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-test NEXT_PUBLIC_ADSENSE_CONSENT_READY=true NEXT_PUBLIC_ADSENSE_SLOT_LANDING=123 NEXT_PUBLIC_ADSENSE_SLOT_TOOL=456 npm run dev -- --port 3000",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
