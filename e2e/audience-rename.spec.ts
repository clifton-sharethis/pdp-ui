import { test, expect } from "@playwright/test";

import {
  createNewAudience,
  deleteCurrentAudience,
  gotoTab,
  renameAudience,
} from "./helpers/audienceBuilder";

/**
 * Renaming an audience via the inline name editor (auto-saved) persists across a
 * tab navigation. (Runs against the local dev server build.)
 */
test("rename an audience and confirm it persists", async ({ page }) => {
  await page.goto("/home");
  await createNewAudience(page);
  await expect(
    page.getByRole("heading", { name: "Audience Definition" })
  ).toBeVisible();

  const newName = `e2e-renamed-${Date.now()}`;
  await renameAudience(page, newName);

  // Navigate away and back (SPA) — the renamed value is still there.
  await gotoTab(page, "Audience Delivery");
  await gotoTab(page, "Audience Targeting");
  await expect(page.getByRole("textbox").first()).toHaveValue(newName);

  await deleteCurrentAudience(page);
});
