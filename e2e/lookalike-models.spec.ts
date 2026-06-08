import { test, expect } from "@playwright/test";

/**
 * Lookalike Models module (/lookalike-models): the Models + Audience Deliveries
 * lists, pagination, and the create modal. We do NOT submit a new model — that
 * starts real model processing — so the create test cancels.
 */
test.describe("Lookalike Models", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/lookalike-models");
    await expect(
      page.getByRole("heading", { name: "Lookalike Models" })
    ).toBeVisible({ timeout: 45_000 });
  });

  test("shows the models and deliveries sections", async ({ page }) => {
    await expect(
      page.getByRole("button", { name: "Create Lookalike Model" })
    ).toBeVisible();
    await expect(page.getByPlaceholder("Search by model name")).toBeVisible();
    await expect(
      page.getByText("Lookalike Audience Deliveries", { exact: true })
    ).toBeVisible();
  });

  test("models list pagination advances", async ({ page }) => {
    // The models list shows "Page 1 of N"; Next advances it.
    await expect(page.getByText(/Page 1 of \d+/).first()).toBeVisible();
    await page.getByRole("button", { name: "Next" }).first().click();
    await expect(page.getByText(/Page 2 of \d+/).first()).toBeVisible({
      timeout: 20_000,
    });
  });

  test("the create modal opens", async ({ page }) => {
    await page.getByRole("button", { name: "Create Lookalike Model" }).click();
    const dialog = page.getByRole("dialog", { name: "Create Lookalike Model" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByPlaceholder("Enter model name")).toBeVisible();
    await expect(
      dialog.getByPlaceholder("Enter model description")
    ).toBeVisible();
    // Close without creating a model.
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
  });
});
