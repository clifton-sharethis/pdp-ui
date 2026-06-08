import { test, expect } from "@playwright/test";

import {
  applyFirstModel,
  applyFirstPurchaseData,
  createNewAudience,
  deleteCurrentAudience,
} from "./helpers/audienceBuilder";

/**
 * Advanced targeting: applying a Lookalike Model and Purchase Based Data. Each
 * should move its card out of the "No Applied ... yet" empty state.
 */
test("apply a lookalike model and purchase based data", async ({ page }) => {
  await page.goto("/home");
  await createNewAudience(page);
  await expect(
    page.getByRole("heading", { name: "Audience Definition" })
  ).toBeVisible();

  await applyFirstModel(page);
  await expect(page.getByText("No Applied Model yet")).toHaveCount(0);

  await applyFirstPurchaseData(page);
  await expect(
    page.getByText("No Applied Purchase Based Data yet")
  ).toHaveCount(0);

  await deleteCurrentAudience(page);
});
