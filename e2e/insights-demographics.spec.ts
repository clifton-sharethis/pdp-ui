import { test, expect } from "@playwright/test";

import {
  captureOrganizations,
  createNewAudience,
  currentOrgInsightsDefaults,
  deleteCurrentAudience,
  gotoTab,
  readEditInsightsState,
  setChartVisibility,
  waitForInsightsSaved,
} from "./helpers/audienceBuilder";

/**
 * Demographics insights coverage:
 *  1. a brand-new audience's visible charts honour the org's configured
 *     `audience_insights.default_charts` (not the "all charts" fallback);
 *  2. a per-chart setting changed in a demographic chart's drill-down persists
 *     across a reload;
 *  3. a visibility change made in the Edit Insights popover persists across a
 *     reload.
 *
 * Runs against the local build (defaults rely on current-branch UI).
 */

/**
 * Maps an org `default_charts` value (the backend's chart vocabulary) to the
 * label shown in the Edit Insights popover. Mirrors CHART_VALUE_MAP ∘
 * INSIGHTS_CHART_LABELS in src; kept inline so the e2e suite stays decoupled
 * from src and so config drift surfaces as a test failure.
 */
const VALUE_TO_LABEL: Record<string, string> = {
  categories: "Top Categories",
  channel: "Top Channel",
  date: "Interest Over Time",
  domain: "Top Domain",
  concepts: "Top Topics",
  asn_org: "ASN Org",
  city: "City",
  postal_code: "Postal Code",
  language: "Language",
  device_type: "Device Type",
  os: "OS",
  age: "Age",
  dwelling_types: "Dwelling Type",
  education: "Education",
  genders: "Gender",
  home_owner: "Home Ownership",
  incomes: "Income",
  household_incomes: "Household Income",
  marital_statuses: "Marital Status",
  net_worths: "Net Worth",
  occupation_categories: "Occupation",
  political_parties: "Political Party",
  geo_iso: "Country",
  geo_subiso: "State",
  amex_card: "Amex Card Ownership",
  cat_owner: "Cat Ownership",
  children_hh: "Household with Children",
  credit_card: "Credit Card Ownership",
  dog_owner: "Dog Ownership",
  owns_investments: "Investment Ownership",
  pet_owner: "Pet Ownership",
  premium_amex_card: "Premium Amex Card Ownership",
  premium_card: "Premium Credit Card Ownership",
  owns_stocks_and_bonds: "Stocks & Bonds Ownership",
};

test("a new audience's visible charts match the org's default_charts", async ({
  page,
}) => {
  // Capture the org config before it's fetched (the authenticated layout fetches
  // it on load). The wire payload is snake_case (camelization is client-side).
  const orgs = captureOrganizations(page);
  await page.goto("/home");

  await createNewAudience(page);
  await gotoTab(page, "Audience Insights");

  await expect
    .poll(() => orgs.body, { timeout: 30_000 })
    .toBeDefined();
  const { defaultCharts } = await currentOrgInsightsDefaults(page, orgs);

  test.skip(
    defaultCharts.length === 0,
    "Org has no audience_insights.default_charts configured — nothing to assert against (the UI would fall back to showing all charts)."
  );

  // Expected: exactly the org defaults are checked, among the charts the popover
  // shows (a disabled category is filtered out entirely). If defaults were
  // ignored, the store falls back to ALL implemented charts → the sets diverge.
  const expectedLabels = defaultCharts
    .map((v) => VALUE_TO_LABEL[v])
    .filter(Boolean);
  const { checked, shown } = await readEditInsightsState(page);
  const expectedShown = [...new Set(expectedLabels)].filter((l) =>
    shown.has(l)
  );

  expect(expectedShown.length).toBeGreaterThan(0);
  expect([...checked].sort()).toEqual(expectedShown.sort());

  await gotoTab(page, "Audience Targeting");
  await deleteCurrentAudience(page);
});

test("a demographic chart's drill-down metric persists across a reload", async ({
  page,
}) => {
  const TARGET = "Amex Card Ownership"; // a "new" demographic chart

  await page.goto("/home");
  await createNewAudience(page);
  await gotoTab(page, "Audience Insights");

  // The chart must be visible to drill into it. Skip if its category is off.
  const { shown } = await readEditInsightsState(page);
  test.skip(
    !shown.has(TARGET),
    `"${TARGET}" is not available for this org (its category is disabled).`
  );
  await setChartVisibility(page, TARGET, true);

  // Drill into the chart's detail view.
  const heading = page.getByRole("heading", {
    name: new RegExp(`^${TARGET} for`),
  });
  await heading.first().waitFor({ state: "visible", timeout: 30_000 });
  await heading.first().click();

  const save = page.getByTestId("save-settings");
  await save.waitFor({ state: "visible", timeout: 30_000 });
  // Demographics default to the "percentage" view.
  await expect(page.getByText("Show percentage", { exact: true })).toBeVisible();

  // Change the metric and Save (the detail view's explicit, debounced save).
  await page.getByRole("combobox").first().click();
  await page.getByRole("option", { name: "Show total" }).click();
  await expect(save).toBeEnabled();
  await waitForInsightsSaved(page, () => save.click());
  // sonner renders the toast text in both the visible toast and an aria-live
  // region, so match the first (see the Toasts gotcha in the README).
  await expect(page.getByText("Chart settings saved.").first()).toBeVisible({
    timeout: 10_000,
  });

  // Reload from the grid, let the store re-hydrate from the saved insights, then
  // re-open the chart — its metric should come back as the saved "total".
  await page.getByRole("button", { name: "Back to Insights" }).click();
  await page.reload();
  await page
    .getByRole("heading", { name: /^Top Topics for/ })
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(3_000);

  await heading.first().waitFor({ state: "visible", timeout: 30_000 });
  await heading.first().click();
  await page
    .getByTestId("save-settings")
    .waitFor({ state: "visible", timeout: 30_000 });
  await expect(page.getByText("Show total", { exact: true })).toBeVisible({
    timeout: 20_000,
  });

  await page.getByRole("button", { name: "Back to Insights" }).click();
  await gotoTab(page, "Audience Targeting");
  await deleteCurrentAudience(page);
});

test("an Edit Insights visibility change persists across a reload", async ({
  page,
}) => {
  const TARGET = "Stocks & Bonds Ownership"; // a "new" demographic chart
  const headingRe = new RegExp(`^${TARGET} for`);

  await page.goto("/home");
  await createNewAudience(page);
  await gotoTab(page, "Audience Insights");

  const { checked, shown } = await readEditInsightsState(page);
  test.skip(
    !shown.has(TARGET),
    `"${TARGET}" is not available for this org (its category is disabled).`
  );

  // Flip the target's visibility and persist it.
  const wasVisible = checked.has(TARGET);
  const changed = await setChartVisibility(page, TARGET, !wasVisible);
  expect(changed).toBe(true);

  // Reload — the flipped state must survive (loaded from conversation.insights).
  await page.reload();
  await page
    .getByRole("heading", { name: /^Top Topics for/ })
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(2_000);

  // The grid reflects the new visibility...
  if (!wasVisible) {
    await expect(page.getByRole("heading", { name: headingRe })).toBeVisible({
      timeout: 20_000,
    });
  } else {
    await expect(page.getByRole("heading", { name: headingRe })).toHaveCount(0);
  }

  // ...and so does the editor's checkbox.
  const after = await readEditInsightsState(page);
  expect(after.checked.has(TARGET)).toBe(!wasVisible);

  await gotoTab(page, "Audience Targeting");
  await deleteCurrentAudience(page);
});
