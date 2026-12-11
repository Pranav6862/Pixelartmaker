import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testIgnore: ["**/ads-consent.spec.ts", "**/ads-off.spec.ts", "**/usage-counter.spec.ts"],
  fullyParallel: false,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
    // Allows CI/sandbox runners to use a compatible system Chromium when the
    // Playwright-managed browser download is unavailable. Normal local runs
    // continue to use Playwright's pinned browser.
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
    command: "npm run dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
