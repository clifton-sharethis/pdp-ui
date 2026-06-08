import { test, expect } from "@playwright/test";

import {
  createNewAudience,
  customizeInsights,
  deleteCurrentAudience,
  editChartDetail,
  exportInsightsToPptx,
  gotoTab,
  viewChartDataTable,
} from "./helpers/audienceBuilder";

/**
 * The Insights editor: add a chart, remove a chart (Edit Insights popover), and
 * change a chart's metric + Save (detail view). Runs against the local build.
 */
test("customize insights: add/remove chart and change metric", async ({
  page,
}) => {
  await page.goto("/home");
  await createNewAudience(page);
  await gotoTab(page, "Audience Insights");

  await customizeInsights(page);

  // The edits stuck: Age is shown, Top Domain is not.
  await expect(page.getByRole("heading", { name: /Age for/ })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Top Domains? for/ })
  ).toHaveCount(0);

  // A chart's detail view can show its underlying data table.
  await viewChartDataTable(page);

  // A chart's detail view can sort its data and rename the chart (then Save).
  await editChartDetail(page);
  await expect(
    page.getByRole("heading", { name: "e2e Custom Topics" })
  ).toBeVisible();

  // Export the insights to PPTX.
  const pptxName = await exportInsightsToPptx(page);
  expect(pptxName).toMatch(/\.pptx$/);

  await gotoTab(page, "Audience Targeting");
  await deleteCurrentAudience(page);
});
