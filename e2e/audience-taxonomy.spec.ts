import { test, expect } from "@playwright/test";

import {
  createNewAudience,
  deleteCurrentAudience,
  verifyAddToTaxonomyModal,
} from "./helpers/audienceBuilder";

/**
 * "Add to Taxonomy" modal flow. We open the modal, pick a taxonomy, confirm the
 * folder/name/submit are wired, then cancel — we intentionally do NOT submit, to
 * avoid creating persistent nodes in the shared dev taxonomy.
 */
test("Add to Taxonomy modal is wired up", async ({ page }) => {
  await page.goto("/home");
  await createNewAudience(page);
  await expect(
    page.getByRole("heading", { name: "Audience Definition" })
  ).toBeVisible();

  await verifyAddToTaxonomyModal(page);

  await deleteCurrentAudience(page);
});
