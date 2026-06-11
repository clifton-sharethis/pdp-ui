import { test, expect } from "@playwright/test";

import {
  downloadDeliveriesCsv,
  dwell,
  filterDeliveriesBy,
  filterDeliveriesByStatus,
  goToDeliveriesPage,
  sortDeliveries,
} from "./helpers/audienceBuilder";

/**
 * The "Audience Delivery" list page (/deliveries) — read-only coverage of the
 * list, search, sort and filter controls, and navigating into an audience.
 */
test.describe("Deliveries list", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/deliveries");
    await expect(page.getByText("Audiences", { exact: true })).toBeVisible();
  });

  test("renders the audiences table with rows", async ({ page }) => {
    const table = page.getByRole("table");
    await expect(table).toBeVisible();
    // Header row + at least one data row.
    const rows = table.getByRole("row");
    expect(await rows.count()).toBeGreaterThan(1);
    await expect(page.getByRole("navigation", { name: "pagination" })).toBeVisible();
    await dwell(page);
  });

  test("search filters the list", async ({ page }) => {
    const search = page.getByPlaceholder("Search audiences...");
    await expect(search).toBeVisible();

    // A query that should match nothing yields an empty result set.
    await search.fill("zzz-no-such-audience-zzz");
    await expect(async () => {
      const dataRows = await page
        .getByRole("table")
        .getByRole("row")
        .count();
      // Only the header row (or an empty-state row) should remain.
      expect(dataRows).toBeLessThanOrEqual(2);
    }).toPass({ timeout: 20_000 });
    await dwell(page); // empty result set

    await search.fill("");
    await expect(async () => {
      const dataRows = await page.getByRole("table").getByRole("row").count();
      expect(dataRows).toBeGreaterThan(1);
    }).toPass({ timeout: 20_000 });
    await dwell(page); // results restored
  });

  test("sort and filter popovers open", async ({ page }) => {
    await page.getByRole("button", { name: "Sort" }).click();
    await expect(page.getByRole("dialog").or(page.getByRole("menu"))).toBeVisible();
    await dwell(page);
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Filter" }).click();
    await expect(page.getByRole("dialog").or(page.getByRole("menu"))).toBeVisible();
    await dwell(page);
    await page.keyboard.press("Escape");
  });

  test("opening an audience navigates to its delivery page", async ({ page }) => {
    const firstAudienceLink = page
      .getByRole("table")
      .getByRole("link")
      .first();
    await expect(firstAudienceLink).toBeVisible();
    await firstAudienceLink.click();
    await expect(page).toHaveURL(/audience-delivery/);
    await dwell(page);
  });

  test("downloads the audiences CSV", async ({ page }) => {
    const filename = await downloadDeliveriesCsv(page);
    expect(filename).toMatch(/\.csv$/);
  });

  test("filtering by status adds a filter chip", async ({ page }) => {
    await filterDeliveriesByStatus(page, "Archived");
    await expect(
      page.getByRole("button", { name: "Remove Archived" })
    ).toBeVisible();
    await dwell(page);
  });

  test("filtering by tag adds a filter chip", async ({ page }) => {
    await filterDeliveriesBy(page, "Tags", "e2etest");
    await expect(
      page.getByRole("button", { name: "Remove e2etest" })
    ).toBeVisible();
    await dwell(page);
  });

  test("filtering by creator narrows the list", async ({ page }) => {
    const removeChips = page.getByRole("button", { name: /^Remove / });
    const before = await removeChips.count();
    await filterDeliveriesBy(page, "Created By", "wpaz@sharethis.com");
    // A new filter chip appears (the creator chip label may be an email or name).
    await expect(async () => {
      expect(await removeChips.count()).toBeGreaterThan(before);
    }).toPass({ timeout: 10_000 });
    await dwell(page);
  });

  test("changing the sort order reorders the rows", async ({ page }) => {
    const row1 = page.getByRole("table").getByRole("row").nth(1);
    const before = await row1.innerText();
    await sortDeliveries(page, /Name A/);
    await expect(async () => {
      const after = await page
        .getByRole("table")
        .getByRole("row")
        .nth(1)
        .innerText();
      expect(after).not.toBe(before);
    }).toPass({ timeout: 20_000 });
    await dwell(page);
  });

  test("pagination changes the rows", async ({ page }) => {
    const firstRow = page.getByRole("table").getByRole("row").nth(1);
    const before = await firstRow.innerText();
    await goToDeliveriesPage(page, 2);
    await expect(async () => {
      const after = await page
        .getByRole("table")
        .getByRole("row")
        .nth(1)
        .innerText();
      expect(after).not.toBe(before);
    }).toPass({ timeout: 20_000 });
    await dwell(page);
  });
});
