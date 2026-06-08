import { test, expect } from "@playwright/test";

import { announce, dwell, startDemo } from "./helpers/audienceBuilder";

/**
 * Watchable tour of the Home landing page: welcome, Quick Actions, the audience
 * type cards, and recent activity. Read-only. Run with
 * `npm run e2e:watch -- home`.
 */
test("Home — module demo (single session)", async ({ page }) => {
  test.setTimeout(180_000);

  await startDemo(page); // lands on /home

  await announce(page, "Home — your landing page");
  await expect(
    page.getByRole("heading", { name: /Welcome back/ })
  ).toBeVisible();
  await dwell(page);

  await announce(page, "Quick Actions + audience types");
  await expect(page.getByRole("heading", { name: "Quick Actions" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Build Audience" }).first()
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Lookalike Audience" }).first()
  ).toBeVisible();
  await dwell(page);

  await announce(page, "Recent organization activity");
  await expect(
    page.getByRole("heading", { name: "Recent Organization Activities" })
  ).toBeVisible();
  await dwell(page);
});
