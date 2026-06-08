import { test, expect } from "@playwright/test";

import {
  addCountryFilter,
  createNewAudience,
  deleteCurrentAudience,
  readAudienceSize,
  waitForAudienceSizeChange,
} from "./helpers/audienceBuilder";

/**
 * Targeting filters: adding a country to the Country filter re-estimates the
 * audience size. (Runs against the local dev server build.)
 */
test("adding a country filter re-estimates the audience size", async ({
  page,
}) => {
  await page.goto("/home");
  await createNewAudience(page);
  await expect(
    page.getByRole("heading", { name: "Audience Definition" })
  ).toBeVisible();

  const before = await readAudienceSize(page);
  expect(before).not.toBe("");

  await addCountryFilter(page, "Canada");
  const after = await waitForAudienceSizeChange(page, before);
  expect(after).not.toBe(before);

  // The country chip reflects the added country.
  await expect(
    page.getByRole("button", { name: /Country:.*Canada/ })
  ).toBeVisible();

  await deleteCurrentAudience(page);
});
