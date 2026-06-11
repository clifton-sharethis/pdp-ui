import { test, expect } from "@playwright/test";

import {
  announce,
  dwell,
  openSidebarItem,
  startDemo,
} from "./helpers/audienceBuilder";

/**
 * Watchable tour of the Settings module: Account, Data Sources, Destinations,
 * API Keys, Organizations. Read-only — interactive bits (edit profile, create
 * API key) are opened then cancelled, never saved. Run with
 * `npm run e2e:watch -- settings`.
 */
test("Settings — module demo (single session)", async ({ page }) => {
  test.setTimeout(300_000);

  await startDemo(page);

  // --- Account ---
  await announce(page, "Settings → Account");
  await openSidebarItem(page, "Settings", "/user", "**/user");
  await expect(page.getByRole("heading", { name: "My Profile" })).toBeVisible({
    timeout: 45_000,
  });
  await dwell(page);
  // Edit profile, then cancel (no save).
  await announce(page, "Edit profile (cancelled — nothing saved)");
  await page.getByRole("button", { name: "Edit" }).first().click();
  await expect(page.getByRole("button", { name: "Save Changes" })).toBeVisible();
  await dwell(page);
  await page.getByRole("button", { name: "Cancel" }).first().click();
  await dwell(page);

  // --- Data Sources ---
  await announce(page, "Settings → Data Sources");
  await openSidebarItem(page, "Settings", "/data-source", "**/data-source");
  await expect(
    page.getByRole("heading", { name: "Data Sources" })
  ).toBeVisible();
  await expect(page.getByRole("table")).toBeVisible();
  await dwell(page);

  // --- Destinations ---
  await announce(page, "Settings → Destinations");
  await openSidebarItem(page, "Settings", "/destination", "**/destination");
  await expect(
    page.getByRole("heading", { name: "Destinations" })
  ).toBeVisible();
  await expect(page.getByRole("table")).toBeVisible();
  await dwell(page);

  // --- API Keys (open the create modal, then cancel — no key generated) ---
  await announce(page, "Settings → API Keys");
  await openSidebarItem(page, "Settings", "/api-keys", "**/api-keys");
  await expect(page.getByRole("heading", { name: "API Keys" })).toBeVisible();
  await dwell(page);
  await announce(page, "Create API Key modal (cancelled — no key generated)");
  await page.getByRole("button", { name: "Create New API Key" }).click();
  const keyDialog = page.getByRole("dialog", { name: "Create API Key" });
  await expect(keyDialog).toBeVisible();
  await dwell(page);
  await keyDialog.getByRole("button", { name: "Cancel" }).click();
  await expect(keyDialog).toBeHidden();
  await dwell(page);

  // --- Organizations ---
  await announce(page, "Settings → Organizations");
  await openSidebarItem(page, "Settings", "/organization", "**/organization");
  await expect(
    page.getByRole("heading", { name: "My Organization" })
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Members" })).toBeVisible();
  await dwell(page);
});
