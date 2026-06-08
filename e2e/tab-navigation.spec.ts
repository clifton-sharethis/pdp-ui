import { test, expect } from "@playwright/test";

import {
  createNewAudience,
  deleteCurrentAudience,
  dwell,
  gotoTab,
} from "./helpers/audienceBuilder";

/**
 * Walks a fresh audience through its three tabs (Targeting -> Insights ->
 * Delivery), asserting each one routes and renders, then cleans up.
 */
test("navigates Audience Targeting / Insights / Delivery tabs", async ({
  page,
}) => {
  await page.goto("/home");
  const conversationId = await createNewAudience(page);

  // Targeting tab (landing): the Audience Definition panel is present.
  await expect(
    page.getByRole("heading", { name: "Audience Definition" })
  ).toBeVisible();
  await dwell(page);

  // Insights tab.
  await gotoTab(page, "Audience Insights");
  await expect(page).toHaveURL(new RegExp(`${conversationId}/custom-insights`));
  await dwell(page);

  // Delivery tab: the submit form is present.
  await gotoTab(page, "Audience Delivery");
  await expect(page).toHaveURL(new RegExp(`${conversationId}/audience-delivery`));
  await expect(page.getByRole("button", { name: "Submit" })).toBeVisible();
  await dwell(page);

  // Back to Targeting.
  await gotoTab(page, "Audience Targeting");
  await expect(page).toHaveURL(new RegExp(`${conversationId}/assistant`));
  await dwell(page);

  await deleteCurrentAudience(page);
});
