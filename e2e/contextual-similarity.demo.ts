import { test, expect } from "@playwright/test";

import {
  announce,
  dwell,
  openSidebarItem,
  startDemo,
} from "./helpers/audienceBuilder";

/**
 * Watchable single-session tour of the Contextual Similarity (Models) module:
 * list → search → open a model → create wizard (cancelled). Run with
 * `npm run e2e:watch -- contextual-similarity`.
 */
test("Contextual Similarity — module demo (single session)", async ({
  page,
}) => {
  test.setTimeout(300_000);

  await startDemo(page);
  await announce(page, "Models → Contextual Similarity");
  await openSidebarItem(
    page,
    "Models",
    "/contextual-similarity",
    "**/contextual-similarity"
  );
  await expect(
    page.getByRole("button", { name: "New Contextual Similarity Model" })
  ).toBeVisible({ timeout: 45_000 });
  await dwell(page);

  // The model list.
  await announce(page, "The model list");
  await expect(page.getByRole("table")).toBeVisible();
  await dwell(page);

  // Search narrows it.
  await announce(page, "Search the list");
  const search = page.getByPlaceholder("Search by name...");
  await search.fill("ev");
  await dwell(page);
  await search.fill("");
  await dwell(page);

  // Open a model's detail.
  await announce(page, "Open a model's detail");
  await page.getByRole("table").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/contextual-similarity\/[^/]+/);
  await dwell(page);

  // Back to the list (SPA) and open the create wizard.
  await openSidebarItem(
    page,
    "Models",
    "/contextual-similarity",
    "**/contextual-similarity"
  );
  await announce(page, "New model wizard (cancelled — would start ML processing)");
  await page
    .getByRole("button", { name: "New Contextual Similarity Model" })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "New Contextual Similarity Model",
  });
  await expect(dialog.getByText("Step 1 of 3")).toBeVisible();
  await expect(dialog.getByPlaceholder("Enter name")).toBeVisible();
  await dwell(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await dwell(page);
});
