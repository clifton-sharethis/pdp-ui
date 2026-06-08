import { test, expect } from "@playwright/test";

import {
  announce,
  dwell,
  openSidebarItem,
  startDemo,
} from "./helpers/audienceBuilder";

/**
 * Watchable single-session tour of the Lookalike Models module: the Models +
 * Audience Deliveries lists → pagination → create modal (cancelled). Run with
 * `npm run e2e:watch -- lookalike-models`.
 */
test("Lookalike Models — module demo (single session)", async ({ page }) => {
  test.setTimeout(300_000);

  await startDemo(page);
  await announce(page, "Models → Lookalike Models");
  await openSidebarItem(
    page,
    "Models",
    "/lookalike-models",
    "**/lookalike-models"
  );
  await expect(
    page.getByRole("heading", { name: "Lookalike Models" })
  ).toBeVisible({ timeout: 45_000 });
  await dwell(page);

  // The two lists: models and audience deliveries.
  await announce(page, "Models + Audience Deliveries lists");
  await expect(
    page.getByText("Lookalike Audience Deliveries", { exact: true })
  ).toBeVisible();
  await dwell(page);

  // Paginate the models list.
  await announce(page, "Paginate the models list");
  await expect(page.getByText(/Page 1 of \d+/).first()).toBeVisible();
  await page.getByRole("button", { name: "Next" }).first().click();
  await expect(page.getByText(/Page 2 of \d+/).first()).toBeVisible({
    timeout: 20_000,
  });
  await dwell(page);

  // Create modal (cancelled — submitting would start model processing).
  await announce(page, "Create model modal (cancelled — would start processing)");
  await page.getByRole("button", { name: "Create Lookalike Model" }).click();
  const dialog = page.getByRole("dialog", { name: "Create Lookalike Model" });
  await expect(dialog.getByPlaceholder("Enter model name")).toBeVisible();
  await expect(dialog.getByPlaceholder("Enter model description")).toBeVisible();
  await dwell(page);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await dwell(page);
});
