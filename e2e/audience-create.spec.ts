import { test, expect } from "@playwright/test";

import {
  TEST_DESTINATION,
  addTag,
  archiveCurrentAudience,
  createNewAudience,
  dwell,
  fillDeliveryCustomField,
  selectDestination,
  uniqueAudienceName,
} from "./helpers/audienceBuilder";

/**
 * The core happy path: create an audience, confirm its default targeting, fill
 * out and submit the delivery form, verify the submit succeeded, then delete
 * the record so the run leaves no residue.
 */
test("create an audience and submit a delivery", async ({ page }) => {
  await page.goto("/home");
  await createNewAudience(page);

  // --- Targeting: a brand-new audience comes with a default size + country. ---
  await expect(
    page.getByRole("heading", { name: "Audience Definition" })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Country:/ })
  ).toBeVisible();
  await dwell(page); // take in the targeting screen

  // --- Delivery form ---
  await page.getByRole("link", { name: "Audience Delivery" }).first().click();
  await page.waitForURL("**/audience-delivery", { timeout: 45_000 });
  await dwell(page); // delivery form loaded

  const name = uniqueAudienceName();
  const nameInput = page.getByRole("textbox", { name: /Audience Name/ });
  await nameInput.fill(name);

  await fillDeliveryCustomField(page, `e2e-campaign-${Date.now()}`);
  await addTag(page, "e2etest");
  await selectDestination(page, TEST_DESTINATION);
  await dwell(page); // form filled out, before submit

  await page.getByRole("button", { name: "Submit" }).click();

  // After a successful submit the audience leaves "draft": the action button
  // becomes "Save" and an "Archive" button appears.
  await expect(page.getByRole("button", { name: "Save" })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByRole("button", { name: "Archive" })).toBeVisible();
  await dwell(page); // submitted state (Save + Archive)

  // --- Cleanup: archive (Delete is disabled once a delivery is configured). ---
  await archiveCurrentAudience(page);
  await dwell(page); // archived
});
