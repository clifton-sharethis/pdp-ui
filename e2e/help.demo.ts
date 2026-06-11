import { test, expect } from "@playwright/test";

import { announce, dwell, startDemo } from "./helpers/audienceBuilder";

/**
 * Watchable tour of the Help docs: the Getting Started index and opening an
 * article. Read-only. Run with `npm run e2e:watch -- help`.
 */
test("Help — module demo (single session)", async ({ page }) => {
  test.setTimeout(180_000);

  await startDemo(page);

  // Help is a top-level sidebar link.
  await announce(page, "Help & documentation");
  await page.locator('a[href="/help"]').first().click();
  await page.waitForURL("**/help", { timeout: 45_000 });
  await expect(
    page.getByRole("heading", { name: "Getting Started" })
  ).toBeVisible({ timeout: 45_000 });
  await dwell(page);

  // Open a guide article.
  await announce(page, "Open a help article");
  await page.locator('a[href^="/help/"]:visible').first().click();
  await page.waitForURL("**/help/**", { timeout: 30_000 });
  await dwell(page);
});
