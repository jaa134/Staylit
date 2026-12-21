import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4397";
const preview = "serve .output/public --listen tcp://127.0.0.1:4397 --no-clipboard";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  updateSnapshots: "none",
  workers: 3,
  forbidOnly: !!process.env.CI,
  reporter: [[process.env.CI ? "github" : "list"], ["html", { open: "never" }]],

  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    actionTimeout: 8000,
  },

  projects: [
    {
      name: "layout",
      testDir: "./tests/layout",
      snapshotPathTemplate: "{testDir}/snapshots/{arg}{ext}",
      use: { reducedMotion: "reduce" },
    },

    { name: "chromium", use: { browserName: "chromium", viewport: { width: 1366, height: 820 } } },

    {
      name: "firefox",
      testIgnore: "**/accessibility.spec.ts",
      use: { browserName: "firefox", viewport: { width: 1024, height: 768 } },
    },

    {
      name: "mobile-webkit",
      testIgnore: "**/accessibility.spec.ts",
      use: { browserName: "webkit", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],

  webServer: {
    command:
      process.env.PLAYWRIGHT_SKIP_BUILD === "1" ? preview : "npm run build && npm run verify:release && " + preview,
    url: baseURL,
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
