import { test, expect } from "@playwright/test";

import {
  addKeywordsViaPaste,
  applyAllSuggestedKeywords,
  clearAllKeywords,
  createNewAudience,
  deleteCurrentAudience,
  gotoTab,
  readAudienceSize,
  readInsightsSignature,
  waitForAudienceSizeChange,
  waitForInsightsChange,
} from "./helpers/audienceBuilder";

/**
 * Defining the audience should re-estimate the size AND change the insights at
 * every stage: empty → after keywords → after applying similar suggestions.
 * (Runs against the local dev server build.)
 */
test("audience size and insights react at each definition stage", async ({
  page,
}) => {
  await page.goto("/home");
  await createNewAudience(page);
  await expect(
    page.getByRole("heading", { name: "Audience Definition" })
  ).toBeVisible();

  // --- Stage 0: brand-new, keyword-less audience ---
  const sizeEmpty = await readAudienceSize(page);
  expect(sizeEmpty).not.toBe("");
  const insightsEmpty = await readInsightsSignature(page);

  // --- Stage 1: define keywords ---
  await gotoTab(page, "Audience Targeting");
  await addKeywordsViaPaste(page, [
    "energy drinks",
    "soda",
    "sports drink",
    "cola",
  ]);
  const sizeAfterKeywords = await waitForAudienceSizeChange(page, sizeEmpty);
  expect(sizeAfterKeywords).not.toBe(sizeEmpty);
  const insightsAfterKeywords = await waitForInsightsChange(page, insightsEmpty);
  expect(insightsAfterKeywords).not.toBe(insightsEmpty);

  // --- Stage 2: select all similar suggestions and apply ---
  await gotoTab(page, "Audience Targeting");
  const applied = await applyAllSuggestedKeywords(page);
  expect(applied).toBeGreaterThan(0);
  const sizeAfterSuggestions = await waitForAudienceSizeChange(
    page,
    sizeAfterKeywords
  );
  expect(sizeAfterSuggestions).not.toBe(sizeAfterKeywords);
  const insightsAfterSuggestions = await waitForInsightsChange(
    page,
    insightsAfterKeywords
  );
  expect(insightsAfterSuggestions).not.toBe(insightsAfterKeywords);

  // --- Stage 3: Clear All keywords → size re-estimates back up (shrinks set) ---
  await gotoTab(page, "Audience Targeting");
  await clearAllKeywords(page);
  const sizeCleared = await waitForAudienceSizeChange(page, sizeAfterSuggestions);
  expect(sizeCleared).not.toBe(sizeAfterSuggestions);

  // Cleanup (no delivery configured, so Delete is allowed).
  await deleteCurrentAudience(page);
});
