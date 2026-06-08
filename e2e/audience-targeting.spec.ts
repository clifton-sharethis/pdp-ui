import { test, expect } from "@playwright/test";

import {
  createNewAudience,
  deleteCurrentAudience,
  selectDataSource,
  toggleSmartDefinition,
} from "./helpers/audienceBuilder";

/**
 * Audience Definition panel controls: the Smart Definition toggle and the Data
 * Source selector. (Runs against the local dev server build.)
 */
test("smart definition toggle and data source selection", async ({ page }) => {
  await page.goto("/home");
  await createNewAudience(page);
  await expect(
    page.getByRole("heading", { name: "Audience Definition" })
  ).toBeVisible();

  // Smart Definition toggles off then back on.
  const off = await toggleSmartDefinition(page);
  expect(off).toBe(false);
  const on = await toggleSmartDefinition(page);
  expect(on).toBe(true);

  // Switch the data source → the chosen source becomes the selected value.
  const source = await selectDataSource(page);
  expect(source.length).toBeGreaterThan(0);
  await expect(
    page.locator('[data-cy="audience-definition"]').getByText(source).first()
  ).toBeVisible();

  await deleteCurrentAudience(page);
});
