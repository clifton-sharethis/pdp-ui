import { test, expect } from "@playwright/test";

import {
  TEST_DESTINATION,
  addCountryFilter,
  addKeywordsViaPaste,
  addTag,
  announce,
  applyAllSuggestedKeywords,
  applyFirstModel,
  applyFirstPurchaseData,
  archiveCurrentAudience,
  createNewAudience,
  customizeInsights,
  deleteCurrentAudience,
  downloadDeliveriesCsv,
  dwell,
  editChartDetail,
  exportInsightsToPptx,
  fillDeliveryCustomField,
  filterDeliveriesBy,
  filterDeliveriesByStatus,
  goToDeliveriesPage,
  gotoDeliveriesViaSidebar,
  gotoTab,
  readAudienceSize,
  readInsightsSignature,
  removeOneKeyword,
  renameAudience,
  reopenAudienceFromDeliveries,
  saveDelivery,
  selectDataSource,
  sortDeliveries,
  startDemo,
  toggleSmartDefinition,
  uniqueAudienceName,
  uploadKeywordsCsv,
  verifyAddToTaxonomyModal,
  viewChartDataTable,
  waitForAudienceSizeChange,
  waitForInsightsChange,
} from "./helpers/audienceBuilder";

/**
 * The comprehensive single run: a human-watchable tour that exercises EVERY
 * Audience Builder feature end-to-end in ONE browser window (login included).
 * Run it with `npm run e2e:watch`.
 *
 * Covers: deliveries list (search/sort/filter/CSV/pagination) → create →
 * country filter (size reacts) → baseline insights → keywords → similar
 * suggestions (size + insights change at each stage) → edit insights once the
 * dashboard has real data (add/remove chart, change metric, save) → Export to
 * PPTX → delivery with custom fields → submit → edit existing (reopen, retag,
 * Save, persists) → archive → 2nd audience: lookalike model + purchase data.
 *
 * The granular, isolated specs cover the same features one-at-a-time for fast,
 * pinpoint CI failures; this single run proves they all work together.
 */
test("Audience Builder — full walkthrough (single session)", async ({
  page,
}) => {
  // Lots of deliberate pauses in watch mode, plus a possibly-slow cold login —
  // give it ample room.
  test.setTimeout(420_000);

  // --- 1. Log in (part of the show) ---
  await startDemo(page);
  await announce(page, "Logged in — Audience Builder demo");
  await dwell(page);

  // --- 2. The Audience Delivery list (via the sidebar — SPA, no reload) ---
  await announce(page, "Audiences list: search, sort, filter, CSV, pagination");
  await gotoDeliveriesViaSidebar(page);
  await expect(page.getByText("Audiences", { exact: true })).toBeVisible();
  await expect(page.getByRole("table")).toBeVisible();
  await dwell(page);

  // Search filters the list...
  const search = page.getByPlaceholder("Search audiences...");
  await search.fill("zzz-no-such-audience-zzz");
  await dwell(page);
  await search.fill(""); // ...then restore
  await dwell(page);

  // Sort + filter controls.
  await page.getByRole("button", { name: "Sort" }).click();
  await dwell(page);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Filter" }).click();
  await dwell(page);
  await page.keyboard.press("Escape");

  // Download CSV + paginate.
  const csvName = await downloadDeliveriesCsv(page);
  expect(csvName).toMatch(/\.csv$/);
  await dwell(page);
  const pageRow1 = await page.getByRole("table").getByRole("row").nth(1).innerText();
  await goToDeliveriesPage(page, 2);
  await expect(async () => {
    const row1 = await page.getByRole("table").getByRole("row").nth(1).innerText();
    expect(row1).not.toBe(pageRow1);
  }).toPass({ timeout: 20_000 });
  await dwell(page);

  // Filter by status → a filter chip appears; then clear it.
  await filterDeliveriesByStatus(page, "Archived");
  await dwell(page);
  await page.getByRole("button", { name: "Remove Archived" }).click();
  await dwell(page);

  // Filter by tag → chip; then clear it.
  await filterDeliveriesBy(page, "Tags", "e2etest");
  await expect(page.getByRole("button", { name: "Remove e2etest" })).toBeVisible();
  await dwell(page);
  await page.getByRole("button", { name: "Remove e2etest" }).click();
  await dwell(page);

  // Change the sort order.
  await sortDeliveries(page, /Name A/);
  await dwell(page);

  // --- 3. Create a new audience ---
  await announce(page, "Creating a new audience");
  const conversationId = await createNewAudience(page);

  // --- 4. Audience Targeting (the default tab) ---
  await announce(page, "Audience Targeting — the Audience Definition panel");
  await expect(
    page.getByRole("heading", { name: "Audience Definition" })
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Country:/ })).toBeVisible();
  await dwell(page);

  // --- 5. Targeting filter: add a country → size re-estimates ---
  await announce(page, "Add a country filter → audience size re-estimates");
  const sizeBeforeCountry = await readAudienceSize(page);
  await addCountryFilter(page, "Canada");
  const sizeAfterCountry = await waitForAudienceSizeChange(
    page,
    sizeBeforeCountry
  );
  expect(sizeAfterCountry).not.toBe(sizeBeforeCountry);
  await dwell(page);

  // --- 6. First Insights visit: baseline (before defining the audience) ---
  await announce(page, "Insights — baseline (empty audience)");
  await gotoTab(page, "Audience Insights");
  const insightsEmpty = await readInsightsSignature(page);
  await dwell(page);

  // --- 7. Define keywords → size re-estimates, insights change ---
  await announce(page, "Define keywords → size + insights update");
  await gotoTab(page, "Audience Targeting");
  const sizeBeforeKeywords = await readAudienceSize(page);
  await addKeywordsViaPaste(page, [
    "energy drinks",
    "soda",
    "sports drink",
    "cola",
  ]);
  const sizeAfterKeywords = await waitForAudienceSizeChange(
    page,
    sizeBeforeKeywords
  );
  expect(sizeAfterKeywords).not.toBe(sizeBeforeKeywords);
  await dwell(page); // size updated
  const insightsAfterKeywords = await waitForInsightsChange(page, insightsEmpty);
  expect(insightsAfterKeywords).not.toBe(insightsEmpty);
  await dwell(page); // insights changed

  // --- 8. Apply all similar suggestions → size + insights change again ---
  await announce(page, "Apply all similar suggested keywords");
  await gotoTab(page, "Audience Targeting");
  await applyAllSuggestedKeywords(page);
  const sizeAfterSuggestions = await waitForAudienceSizeChange(
    page,
    sizeAfterKeywords
  );
  expect(sizeAfterSuggestions).not.toBe(sizeAfterKeywords);
  await dwell(page); // size updated again
  const insightsAfterSuggestions = await waitForInsightsChange(
    page,
    insightsAfterKeywords
  );
  expect(insightsAfterSuggestions).not.toBe(insightsAfterKeywords);
  await dwell(page); // insights changed again

  // --- 8b. Remove one keyword → size re-estimates (audience keeps the rest) ---
  await announce(page, "Remove a keyword → size re-estimates");
  await gotoTab(page, "Audience Targeting");
  await removeOneKeyword(page);
  const sizeAfterRemoval = await waitForAudienceSizeChange(
    page,
    sizeAfterSuggestions
  );
  expect(sizeAfterRemoval).not.toBe(sizeAfterSuggestions);
  await dwell(page); // size changed after removing a keyword

  // --- 9. Edit Insights — now the dashboard has a filter + keywords (real data):
  //        add a chart, remove one, change a metric, save (dashboard reloads) ---
  await announce(page, "Edit Insights: add a chart, remove one, change a metric, save");
  await gotoTab(page, "Audience Insights");
  await customizeInsights(page);
  await dwell(page);

  // Open a chart's detail and show its underlying data table.
  await announce(page, "Chart detail → Show data table");
  await viewChartDataTable(page);
  await dwell(page);

  // Chart detail: downloads, filter-by-bar, sort the data, rename the chart, Save.
  await announce(page, "Chart detail → download, filter, sort, rename, Save");
  await editChartDetail(page);
  await dwell(page);

  // --- 10. Export the insights to PPTX (on the Insights tab) ---
  await announce(page, "Export insights to PPTX");
  const pptxName = await exportInsightsToPptx(page);
  expect(pptxName).toMatch(/\.pptx$/);
  await dwell(page);

  // --- 11. Delivery: custom fields + name/tags/destination → submit ---
  await announce(page, "Delivery: custom fields, tags, destination → Submit");
  await gotoTab(page, "Audience Delivery");
  await expect(page).toHaveURL(
    new RegExp(`${conversationId}/audience-delivery`)
  );
  await dwell(page);

  await fillDeliveryCustomField(page, `e2e-campaign-${Date.now()}`);
  await dwell(page);

  const deliveryName = uniqueAudienceName();
  await page
    .getByRole("textbox", { name: /Audience Name/ })
    .fill(deliveryName);
  await addTag(page, "e2etest");
  await page.getByRole("combobox", { name: /Destinations/ }).click();
  await page
    .getByRole("option", { name: TEST_DESTINATION, exact: true })
    .click();
  await dwell(page);

  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByRole("button", { name: "Save" })).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByRole("button", { name: "Archive" })).toBeVisible();
  await dwell(page);

  // --- 12. Edit the existing audience: reopen from the list, change a tag, Save ---
  await announce(page, "Edit an existing audience: reopen, change a tag, Save");
  await reopenAudienceFromDeliveries(page, deliveryName);
  // It reopens with the tag it was submitted with → the audience persisted.
  await expect(page.getByRole("button", { name: "Remove e2etest" })).toBeVisible();
  await dwell(page);
  await addTag(page, "e2eedited");
  await saveDelivery(page); // success toast confirms the edit was saved
  await dwell(page); // edit saved

  // Clean up audience #1 (archive — Delete is blocked once delivered).
  await archiveCurrentAudience(page);
  await dwell(page);

  // --- 13. Advanced targeting on a fresh audience: model + purchase data ---
  // (The one-time lookalike *delivery* is gated by the lookalike_model_deliveries
  // org flag, which is off here — see lookalike-delivery.spec.ts.)
  await announce(page, "New audience: advanced targeting controls");
  await createNewAudience(page);
  await expect(
    page.getByRole("heading", { name: "Audience Definition" })
  ).toBeVisible();
  await dwell(page);

  // Rename the audience via the inline name editor.
  await announce(page, "Rename the audience (inline name editor)");
  await renameAudience(page, `e2e-advanced-${Date.now()}`);
  await dwell(page);

  // Smart Definition toggle reacts.
  await announce(page, "Toggle Smart Definition off and back on");
  await toggleSmartDefinition(page);
  await dwell(page);
  await toggleSmartDefinition(page);
  await dwell(page);

  // Switch the Data Source.
  await announce(page, "Switch the Data Source");
  await selectDataSource(page);
  await dwell(page);

  // Import keywords from a CSV file → size re-estimates.
  await announce(page, "Import keywords from a CSV file → size updates");
  const sizeBeforeUpload = await readAudienceSize(page);
  await uploadKeywordsCsv(page, "e2e/fixtures/keywords.csv");
  const sizeAfterUpload = await waitForAudienceSizeChange(page, sizeBeforeUpload);
  expect(sizeAfterUpload).not.toBe(sizeBeforeUpload);
  await dwell(page);

  // Add to Taxonomy: confirm the modal is wired (no submit — avoids creating a
  // persistent node in the shared dev taxonomy).
  await announce(page, "Add to Taxonomy (modal), then apply a model + purchase data");
  await verifyAddToTaxonomyModal(page);
  await dwell(page);

  await applyFirstModel(page);
  await dwell(page); // a lookalike model is applied
  await applyFirstPurchaseData(page);
  await dwell(page); // purchase based data is applied

  // Clean up audience #2 (no delivery configured → Delete is allowed).
  await deleteCurrentAudience(page);
  await dwell(page);
});
