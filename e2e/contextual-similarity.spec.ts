import { test, expect } from "@playwright/test";

/**
 * Contextual Similarity models module (/contextual-similarity): list, search,
 * open a model, and the create wizard modal. We do NOT submit a new model —
 * that kicks off real ML processing — so the create test cancels.
 */
test.describe("Contextual Similarity", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/contextual-similarity");
    await expect(
      page.getByRole("button", { name: "New Contextual Similarity Model" })
    ).toBeVisible({ timeout: 45_000 });
  });

  test("lists models", async ({ page }) => {
    const table = page.getByRole("table");
    await expect(table).toBeVisible();
    expect(await table.getByRole("row").count()).toBeGreaterThan(1);
  });

  test("search narrows the list", async ({ page }) => {
    const search = page.getByPlaceholder("Search by name...");
    await expect(search).toBeVisible();
    await search.fill("zzz-no-such-model-zzz");
    await expect(async () => {
      const rows = await page.getByRole("table").getByRole("row").count();
      expect(rows).toBeLessThanOrEqual(2);
    }).toPass({ timeout: 20_000 });
  });

  test("opens a model detail", async ({ page }) => {
    const firstModel = page.getByRole("table").getByRole("link").first();
    await expect(firstModel).toBeVisible();
    await firstModel.click();
    await expect(page).toHaveURL(/\/contextual-similarity\/[^/]+/);
  });

  test("the create wizard modal opens", async ({ page }) => {
    await page
      .getByRole("button", { name: "New Contextual Similarity Model" })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "New Contextual Similarity Model",
    });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Step 1 of 3")).toBeVisible();
    await expect(dialog.getByPlaceholder("Enter name")).toBeVisible();
    // Close without creating a model.
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});
