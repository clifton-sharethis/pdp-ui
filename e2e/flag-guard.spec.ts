import { test, expect } from "@playwright/test";

/**
 * Sanity coverage for the `disable_audience_builder` gate. The test account has
 * the flag OFF, so the Audience Builder entry points must be reachable. (The
 * flag-ON redirect-to-/home case needs a separate gated account and is out of
 * scope for this happy-path suite.)
 */
test.describe("Audience Builder availability", () => {
  test("the Create Audience entry point is present", async ({ page }) => {
    await page.goto("/home");
    await expect(
      page.locator('[data-cy="add-audience-button"]')
    ).toBeVisible();
  });

  test("the Deliveries route is not blocked", async ({ page }) => {
    await page.goto("/deliveries");
    await expect(page).toHaveURL(/\/deliveries/);
    await expect(page.getByText("Audiences", { exact: true })).toBeVisible();
  });
});
