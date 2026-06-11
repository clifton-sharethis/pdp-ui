import { test, expect } from "@playwright/test";

import {
  createNewAudience,
  deleteCurrentAudience,
  readAudienceSize,
  uploadKeywordsCsv,
  waitForAudienceSizeChange,
} from "./helpers/audienceBuilder";

/**
 * Importing keywords from a CSV file (Keywords card → Upload) applies them and
 * re-estimates the audience size. (Runs against the local dev server build.)
 */
test("upload keywords from a CSV file", async ({ page }) => {
  await page.goto("/home");
  await createNewAudience(page);
  await expect(
    page.getByRole("heading", { name: "Audience Definition" })
  ).toBeVisible();

  const before = await readAudienceSize(page);
  await uploadKeywordsCsv(page, "e2e/fixtures/keywords.csv");
  const after = await waitForAudienceSizeChange(page, before);
  expect(after).not.toBe(before);

  // The imported keywords are now applied.
  await expect(
    page.locator('[data-cy="audience-definition"]').getByText("Coffee").first()
  ).toBeVisible();

  await deleteCurrentAudience(page);
});
