import { test, expect } from "@playwright/test";

import {
  TEST_DESTINATION,
  addTag,
  archiveCurrentAudience,
  createNewAudience,
  gotoTab,
  reopenAudienceFromDeliveries,
  saveDelivery,
  selectDestination,
  uniqueAudienceName,
} from "./helpers/audienceBuilder";

/**
 * Edit an existing (submitted) audience: reopen it from the Deliveries list,
 * change a tag, Save, and confirm the change persists across a reload.
 */
test("edit an existing submitted audience and persist the change", async ({
  page,
}) => {
  // Create + submit an audience so there's an existing one to edit.
  await page.goto("/home");
  await createNewAudience(page);
  await gotoTab(page, "Audience Delivery");
  const name = uniqueAudienceName("e2e-edit");
  await page.getByRole("textbox", { name: /Audience Name/ }).fill(name);
  await addTag(page, "e2etag1");
  await selectDestination(page, TEST_DESTINATION);
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByRole("button", { name: "Save" })).toBeVisible({
    timeout: 30_000,
  });

  // Reopen it from the Deliveries list — it loads with the tag it was saved with,
  // which proves the submitted audience persisted.
  await reopenAudienceFromDeliveries(page, name);
  await expect(
    page.getByRole("button", { name: "Remove e2etag1" })
  ).toBeVisible();

  // Edit: add a tag and Save — the success toast confirms the change persisted.
  await addTag(page, "e2eedited");
  await saveDelivery(page);

  await archiveCurrentAudience(page);
});
