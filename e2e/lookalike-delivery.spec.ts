import { test, expect } from "@playwright/test";

import {
  createNewAudience,
  deleteCurrentAudience,
  gotoTab,
} from "./helpers/audienceBuilder";

/**
 * One-time on-demand Lookalike Model delivery on the Audience Delivery tab.
 * This is gated by the `lookalike_model_deliveries` org flag — when it's off the
 * section isn't rendered, so the test cleans up and skips. It activates
 * automatically if the flag is enabled for the test account.
 */
test("submit a one-time lookalike model delivery", async ({ page }) => {
  await page.goto("/home");
  await createNewAudience(page);
  await gotoTab(page, "Audience Delivery");
  await page.waitForTimeout(1500);

  const hasLookalike =
    (await page.getByText(/lookalike/i).count()) > 0;

  if (!hasLookalike) {
    await gotoTab(page, "Audience Targeting");
    await deleteCurrentAudience(page);
    test.skip(
      true,
      "lookalike_model_deliveries flag is off for this org — section not rendered"
    );
    return;
  }

  // Flag is on: submit the one-time lookalike delivery and confirm it's recorded.
  await page
    .getByRole("button", { name: /Deliver|Submit/ })
    .first()
    .click();
  await expect(
    page.getByText(/success|submitted|delivered/i).first()
  ).toBeVisible({ timeout: 30_000 });

  await gotoTab(page, "Audience Targeting");
  await deleteCurrentAudience(page);
});
