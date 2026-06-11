import { defineConfig, devices } from "@playwright/test";
import { existsSync, readFileSync } from "fs";
import { resolve } from "path";

// Minimal .env.e2e loader so we don't pull in a dotenv dependency.
// Real environment variables always win over the file.
const envPath = resolve(process.cwd(), ".env.e2e");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf-8").split("\n")) {
    const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !(match[1] in process.env)) {
      process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
    }
  }
}

// Default: run THIS branch's code via a local dev server (started below) that
// talks to the live dev API. Point E2E_BASE_URL at a deployed host to test that
// instead (no local server is started then).
const baseURL = process.env.E2E_BASE_URL || "http://localhost:5179";
const useLocalServer = /localhost|127\.0\.0\.1/.test(baseURL);

// "Watch mode": when a human runs headed, slow actions down and let `dwell()`
// pause on key screens. The config is re-loaded in each worker process (whose
// argv does NOT contain --headed), so we latch the flag into an env var in the
// main process and only ever SET it — never clear it — so workers inherit it.
if (process.argv.includes("--headed")) process.env.E2E_WATCH = "1";
const watch = process.env.E2E_WATCH === "1";
const slowMo = watch ? Number(process.env.E2E_SLOWMO ?? 900) : 0;

export default defineConfig({
  testDir: "./e2e",
  // Each test gets up to a minute — these are live, network-bound flows.
  timeout: 120_000,
  // Generous render budget — the local dev server can be slow to serve/compile
  // pages during a long sequential run.
  expect: { timeout: 30_000 },
  // The Audience Builder flows create/mutate real records on dev, so run
  // serially and never in parallel to keep the shared account predictable.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  // These are live, network-bound flows; one retry absorbs transient hiccups
  // (slow renders, popover races) without masking real failures.
  retries: process.env.CI ? 2 : 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    // Tall viewport so the Edit Insights popover (and its Apply button) fit on
    // screen, and so long forms/grids are visible without scrolling.
    viewport: { width: 1440, height: 1300 },
    trace: "retain-on-failure",
    video: "retain-on-failure",
    screenshot: "only-on-failure",
    actionTimeout: 30_000,
    navigationTimeout: 60_000,
    launchOptions: { slowMo },
    // Needed for the Keywords "Paste" action (reads the clipboard).
    permissions: ["clipboard-read", "clipboard-write"],
  },
  // Start the local dev server (this branch) when targeting localhost. Vite's
  // "e2e" mode loads .env.e2e, pointing the build at the dev API.
  webServer: useLocalServer
    ? {
        command: "npm run dev:e2e",
        url: baseURL,
        timeout: 120_000,
        reuseExistingServer: !process.env.CI,
        stdout: "ignore",
        stderr: "pipe",
      }
    : undefined,
  projects: [
    // Logs in once via the email/password form and saves the session.
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      // The granular suite: each test is isolated (its own browser context), so
      // when run headed you'll see a window per test. Reuses the saved login.
      name: "chromium",
      testIgnore: /\.demo\.ts$/,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 1300 },
        storageState: "e2e/.auth/user.json",
      },
      dependencies: ["setup"],
    },
    {
      // The watchable per-module demos (*.demo.ts): each is ONE test, ONE window,
      // start (login) to finish — a fresh context, no setup dependency, so each
      // is a single session. One retry so a transient cold-start hiccup (dev
      // server warming up) doesn't fail an interactive "show me" run.
      name: "demo",
      testMatch: /\.demo\.ts$/,
      retries: 1,
      use: {
        // Not spreading devices["Desktop Chrome"] here: its deviceScaleFactor
        // is incompatible with viewport:null. viewport:null + --start-maximized
        // lets the page fill the real (maximized) window.
        viewport: null,
        launchOptions: { slowMo, args: ["--start-maximized"] },
      },
    },
  ],
});
