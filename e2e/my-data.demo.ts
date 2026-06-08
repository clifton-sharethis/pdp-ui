import { test, expect } from "@playwright/test";

import {
  announce,
  dwell,
  openSidebarItem,
  startDemo,
} from "./helpers/audienceBuilder";

/**
 * Watchable tour of the My Data (Datasets) module: list → search → open a
 * dataset → the New Dataset page (not submitted). Run with
 * `npm run e2e:watch -- my-data`.
 */
test("My Data — module demo (single session)", async ({ page }) => {
  test.setTimeout(240_000);

  await startDemo(page);
  await announce(page, "My Data → Datasets");
  await openSidebarItem(page, "My Data", "/datasets", "**/datasets");
  await expect(page.getByRole("heading", { name: "My Data" })).toBeVisible({
    timeout: 45_000,
  });
  await expect(page.getByRole("table")).toBeVisible();
  await dwell(page);

  // Search the datasets.
  await announce(page, "Search the datasets");
  const search = page.getByPlaceholder("Search...");
  await search.fill("model");
  await dwell(page);
  await search.fill("");
  await dwell(page);

  // Open a dataset's detail (rows are clickable, not <a> links).
  await announce(page, "Open a dataset");
  await page.getByRole("table").getByRole("row").nth(1).click();
  await expect(page).toHaveURL(/\/datasets\/[^/]+/);
  await dwell(page);

  // The New Dataset page (not submitted — would create a real dataset).
  await announce(page, "New Dataset page (not submitted)");
  await openSidebarItem(page, "My Data", "/datasets/new", "**/datasets/new");
  await dwell(page);
});
