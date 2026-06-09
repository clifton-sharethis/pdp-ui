import { Page, expect } from "@playwright/test";

/** A safe, internal dev test destination (dev is full of "LF - ip" audiences). */
export const TEST_DESTINATION = "LF - ip";

/** The audience size readout in the Audience Definition panel header. */
export const AUDIENCE_SIZE_SELECTOR =
  '[data-cy="audience-definition"] .rounded-l-2xl span.font-semibold';

export type AudienceTab =
  | "Audience Targeting"
  | "Audience Insights"
  | "Audience Delivery";

/** Unique, identifiable name so test audiences are easy to spot/clean up. */
export function uniqueAudienceName(prefix = "e2e"): string {
  return `${prefix}-${Date.now()}`;
}

/**
 * Pauses on the current screen so a human can read it during a watched
 * (`--headed`) run. No-op in headless/CI runs. Tune with E2E_DWELL (ms).
 */
export async function dwell(page: Page, ms?: number): Promise<void> {
  if (!process.env.E2E_WATCH) return;
  await page.waitForTimeout(ms ?? Number(process.env.E2E_DWELL ?? 2200));
}

/**
 * Injects a visible cursor dot that follows the (synthetic) mouse and glides to
 * each target via a CSS transition, so a watcher can see where actions happen.
 * Watch mode only. Call once before the first navigation — it uses addInitScript
 * so it re-installs on every document load and survives SPA navigation.
 */
export async function installCursor(page: Page): Promise<void> {
  if (!process.env.E2E_WATCH) return;
  await page.addInitScript(() => {
    const install = () => {
      const id = "__e2e_cursor__";
      if (document.getElementById(id)) return;
      const c = document.createElement("div");
      c.id = id;
      c.style.cssText = [
        "position:fixed",
        "top:0",
        "left:0",
        "width:22px",
        "height:22px",
        "margin:-4px 0 0 -4px",
        "z-index:2147483647",
        "pointer-events:none",
        "border-radius:50%",
        "background:rgba(255,70,70,.55)",
        "border:2px solid #fff",
        "box-shadow:0 0 8px rgba(0,0,0,.5)",
        "transition:left .3s ease,top .3s ease,transform .1s ease",
      ].join(";");
      const root = document.documentElement;
      root.appendChild(c);
      // Follow only the automation's clicks (mousedown), NOT mousemove — so the
      // real mouse moving over the window doesn't drag this cursor around.
      // Playwright synthetic events are isTrusted:true (indistinguishable from a
      // real move), so mousemove can't be filtered; clicks are what the
      // automation drives, so we glide the cursor to each click point.
      addEventListener(
        "mousedown",
        (e) => {
          c.style.left = `${e.clientX}px`;
          c.style.top = `${e.clientY}px`;
          c.style.transform = "scale(.5)";
        },
        true
      );
      addEventListener("mouseup", () => (c.style.transform = "scale(1)"), true);
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", install);
    } else {
      install();
    }
  });
}

/**
 * Shows a fixed overlay banner naming what's currently being tested (watch mode
 * only — no-op in headless). The overlay uses pointer-events:none so it never
 * intercepts clicks, and it survives SPA navigation (same document).
 */
export async function announce(page: Page, text: string): Promise<void> {
  if (!process.env.E2E_WATCH) return;
  await page
    .evaluate((label) => {
      const id = "__e2e_overlay__";
      let el = document.getElementById(id);
      if (!el) {
        el = document.createElement("div");
        el.id = id;
        el.style.cssText = [
          "position:fixed",
          "left:0",
          "right:0",
          "bottom:0",
          "z-index:2147483647",
          "pointer-events:none",
          "background:linear-gradient(0deg,rgba(15,16,30,.92),rgba(15,16,30,.82))",
          "color:#fff",
          "font:600 18px/1.5 system-ui,Segoe UI,sans-serif",
          "padding:12px 20px",
          "text-align:center",
          "letter-spacing:.3px",
          "box-shadow:0 -2px 12px rgba(0,0,0,.35)",
        ].join(";");
        document.body.appendChild(el);
      }
      el.textContent = label;
    }, text)
    .catch(() => {});
}

/**
 * Clicks "Create Audience" in the sidebar and waits for the new conversation's
 * Audience Targeting (assistant) page. Returns the new conversation id.
 */
export async function createNewAudience(page: Page): Promise<string> {
  // Wait for the sidebar button (the authenticated layout can be slow to render
  // on a fresh page load) before clicking.
  const createBtn = page.locator('[data-cy="add-audience-button"]').first();
  await createBtn.waitFor({ state: "visible", timeout: 45_000 });
  await createBtn.click();
  await page.waitForURL("**/conversations/*/assistant", { timeout: 45_000 });
  const match = page.url().match(/conversations\/([^/]+)\//);
  if (!match) throw new Error(`Could not parse conversation id from ${page.url()}`);
  return match[1];
}

/**
 * Shared demo entry point: installs the watch-mode cursor, logs in via the
 * email/password form, and lands on /home. Used by the per-module *.demo.ts
 * tours (which run in the `demo` project with a fresh, logged-out context).
 */
export async function startDemo(page: Page): Promise<void> {
  const email = process.env.E2E_EMAIL;
  const password = process.env.E2E_PASSWORD;
  if (!email || !password) {
    throw new Error(
      "Missing credentials. Set E2E_EMAIL and E2E_PASSWORD (see .env.e2e.example)."
    );
  }
  await installCursor(page); // visible cursor (watch mode)
  await page.goto("/login");
  // The dev server can be slow on a cold start — wait generously.
  const emailField = page.getByRole("textbox", { name: "Work Email" });
  await emailField.waitFor({ state: "visible", timeout: 90_000 });
  await emailField.fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await dwell(page);
  await page.getByRole("button", { name: "Log In" }).click();
  await page.waitForURL("**/home", { timeout: 90_000 });
  await dwell(page);
}

/**
 * Opens a sidebar item by its href, expanding its collapsible group first if the
 * link isn't visible yet. Client-side (SPA) navigation — no full reload.
 */
export async function openSidebarItem(
  page: Page,
  group: string,
  href: string,
  urlGlob: string
): Promise<void> {
  const link = page.locator(`a[href="${href}"]`).first();
  if (!(await link.isVisible().catch(() => false))) {
    await page.getByRole("button", { name: group }).click();
    await link.waitFor({ state: "visible", timeout: 10_000 });
  }
  await link.scrollIntoViewIfNeeded().catch(() => {});
  await link.click();
  await page.waitForURL(urlGlob, { timeout: 45_000 });
}

/**
 * Navigates to the Audience Delivery list the way a real user does — expanding
 * the "Audience Builder" sidebar group (collapsed on /home) and clicking the
 * link. This is client-side (SPA) navigation, so there's no full-page reload.
 */
export async function gotoDeliveriesViaSidebar(page: Page): Promise<void> {
  // Target the sidebar link by href — inside a conversation the name "Audience
  // Delivery" also matches the conversation tab link (which goes elsewhere).
  const link = page.locator('a[href="/deliveries"]').first();
  if (!(await link.isVisible().catch(() => false))) {
    const group = page.getByRole("button", { name: "Audience Builder" });
    if (await group.isVisible().catch(() => false)) {
      await group.click(); // expand the collapsed group (e.g. on /home)
    } else {
      // Inside a conversation the sidebar is icon-collapsed and the group button
      // isn't available — hop Home first via the logo link (still SPA), then open
      // the Audience Builder group.
      await page.locator('a[href="/home"]').first().click();
      await page.waitForURL("**/home", { timeout: 45_000 });
      if (!(await link.isVisible().catch(() => false))) {
        await page.getByRole("button", { name: "Audience Builder" }).click();
      }
    }
  }
  await link.click();
  await page.waitForURL("**/deliveries", { timeout: 45_000 });
}

/** Triggers the Deliveries list "Download CSV" and returns the filename. */
export async function downloadDeliveriesCsv(page: Page): Promise<string> {
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    page.getByRole("button", { name: /Download CSV/ }).click(),
  ]);
  return download.suggestedFilename();
}

/**
 * Filters the Deliveries list by a Status via the Filter popover and verifies a
 * removable filter chip appears. Assumes the Deliveries list is open.
 */
export async function filterDeliveriesByStatus(
  page: Page,
  status = "Archived"
): Promise<void> {
  await filterDeliveriesBy(page, "Status", status);
  await expect(
    page.getByRole("button", { name: `Remove ${status}` })
  ).toBeVisible();
}

/**
 * Opens the Filter popover, expands a section (e.g. "Status", "Tags",
 * "Created By"), selects a value, and applies. The caller asserts the resulting
 * filter chip.
 */
export async function filterDeliveriesBy(
  page: Page,
  section: string,
  value: string
): Promise<void> {
  await page.getByRole("button", { name: "Filter" }).click();
  const popover = page
    .locator('[data-radix-popper-content-wrapper], [role="dialog"]')
    .first();
  await popover.getByText(section, { exact: true }).first().click();
  await popover.getByText(value, { exact: true }).first().click();
  await popover.getByRole("button", { name: "Apply" }).click();
}

/**
 * Changes the Deliveries list ordering via the Sort popover. `label` matches a
 * sort option ("Updated Recently", "Updated Earlier", "Name A–Z", "Name Z–A").
 */
export async function sortDeliveries(
  page: Page,
  label: string | RegExp
): Promise<void> {
  await page.getByRole("button", { name: "Sort" }).click();
  const popover = page
    .locator('[data-radix-popper-content-wrapper], [role="dialog"]')
    .first();
  await popover.getByRole("button", { name: label }).first().click();
}

/** Clicks a page number in the Deliveries list pagination control. */
export async function goToDeliveriesPage(
  page: Page,
  pageNumber: number
): Promise<void> {
  await page
    .getByRole("navigation", { name: "pagination" })
    .getByText(String(pageNumber), { exact: true })
    .first()
    .click();
}

/**
 * Reopens an audience from the Deliveries list by searching its name and
 * clicking its row link. Lands on the audience's delivery page.
 */
export async function reopenAudienceFromDeliveries(
  page: Page,
  name: string
): Promise<void> {
  // SPA navigation only (no full reload) — works from inside a conversation too.
  await gotoDeliveriesViaSidebar(page);
  await page
    .getByText("Audiences", { exact: true })
    .waitFor({ state: "visible", timeout: 30_000 });
  await page.getByPlaceholder("Search audiences...").fill(name);
  const link = page
    .getByRole("table")
    .getByRole("link", { name: new RegExp(name) })
    .first();
  await expect(link).toBeVisible({ timeout: 20_000 });
  await link.click();
  await page.waitForURL("**/audience-delivery", { timeout: 30_000 });
}

/** Switches between the three conversation tabs via their nav links. */
export async function gotoTab(page: Page, tab: AudienceTab): Promise<void> {
  const slug =
    tab === "Audience Targeting"
      ? "assistant"
      : tab === "Audience Insights"
        ? "custom-insights"
        : "audience-delivery";
  await page.getByRole("link", { name: tab }).first().click();
  await page.waitForURL(`**/${slug}`, { timeout: 45_000 });
}

/** Picks a tag in the freeform Tags react-select. */
export async function addTag(page: Page, tag: string): Promise<void> {
  const tags = page.getByRole("combobox", { name: /Tags/ });
  await tags.click();
  await page.keyboard.type(tag);
  // Wait for the freeform "Create <tag>" option to render before committing —
  // pressing Enter before the menu populates is a no-op.
  await page.getByRole("option").first().waitFor({ state: "visible" });
  await page.keyboard.press("Enter");
  // react-select renders the chosen value with a "Remove <tag>" control.
  await expect(
    page.getByRole("button", { name: `Remove ${tag}` })
  ).toBeVisible();
}

/** Reads the current audience size text (e.g. "309.16M") from the panel. */
export async function readAudienceSize(page: Page): Promise<string> {
  const text = await page
    .locator(AUDIENCE_SIZE_SELECTOR)
    .first()
    .textContent();
  return (text ?? "").trim();
}

/**
 * Expands the (collapsible) Keywords card so its actions are visible. The card
 * starts collapsed for an audience with no keywords, which hides the actions.
 * Idempotent — does nothing if the Paste action is already showing.
 */
export async function expandKeywords(page: Page): Promise<void> {
  const paste = page.locator("button:has(.lucide-clipboard-paste)");
  // The card auto-opens when keywords already exist (e.g. after a tab switch),
  // so give it a moment before deciding to toggle — otherwise we'd collapse it.
  try {
    await expect(paste.first()).toBeVisible({ timeout: 3_000 });
    return;
  } catch {
    // Still collapsed — open it.
  }
  await page.getByText("Keywords", { exact: true }).first().click();
  await expect(paste.first()).toBeVisible({ timeout: 10_000 });
}

/**
 * Defines audience keywords via the Keywords card's Paste action (puts them on
 * the clipboard, then clicks Paste). Requires clipboard permissions (granted in
 * the Playwright config).
 */
export async function addKeywordsViaPaste(
  page: Page,
  keywords: string[]
): Promise<void> {
  await expandKeywords(page);
  const before = await readAudienceSize(page);

  const paste = async () => {
    await page.evaluate(
      (text) => navigator.clipboard.writeText(text),
      keywords.join(", ")
    );
    await page.locator("button:has(.lucide-clipboard-paste)").first().click();
  };

  // The clipboard write/read can occasionally race and no-op. Confirm the paste
  // took effect (size re-estimates) and retry once if it didn't.
  await paste();
  try {
    await waitForAudienceSizeChange(page, before, 20_000);
  } catch {
    await paste();
  }
}

/**
 * Waits for the "Similar suggested keywords" to load, selects them all, and
 * applies them. Suggested keywords render as yellow badges (`bg-yellow-200`);
 * clicking each marks it to-add, then the section's "Apply" commits them.
 * Returns the number of suggestions applied.
 */
export async function applyAllSuggestedKeywords(page: Page): Promise<number> {
  await expandKeywords(page);
  const suggestedHeading = page.getByRole("heading", {
    name: /Similar suggested/,
  });
  const badges = page.locator("button.bg-yellow-200");

  // Wait for the suggestions to load (they fetch after keywords are applied).
  await badges.first().waitFor({ state: "visible", timeout: 45_000 });

  // Reveal everything if the list is truncated.
  const showAll = page.getByRole("button", { name: /Show All/ });
  if (await showAll.count()) await showAll.first().click();

  const count = await badges.count();
  for (let i = 0; i < count; i++) await badges.nth(i).click();

  // The section's Apply button is the sibling of the heading.
  await suggestedHeading
    .locator('xpath=following-sibling::button[normalize-space()="Apply"]')
    .first()
    .click();

  return count;
}

/** The Applied keywords section header (contains "Clear All" and "Apply"). */
function appliedKeywordsHeader(page: Page) {
  return page
    .locator("div")
    .filter({ has: page.getByRole("heading", { name: "Applied keywords" }) })
    .last();
}

/**
 * Removes one applied keyword: clicks an applied keyword badge (marking it
 * for removal) and commits with the Applied section's "Apply". The audience
 * keeps its other keywords, so it stays valid for delivery.
 */
export async function removeOneKeyword(page: Page): Promise<void> {
  await expandKeywords(page);
  await page.locator("button:has(.lucide-x)").first().click();
  await appliedKeywordsHeader(page)
    .getByRole("button", { name: "Apply", exact: true })
    .first()
    .click();
}

/**
 * Imports keywords from a CSV file via the Keywords card's Upload action. The
 * Upload action in the Audience Definition panel is scoped there (the chat's
 * upload button lives outside the panel). Caller verifies the size reacts.
 */
export async function uploadKeywordsCsv(
  page: Page,
  filePath: string
): Promise<void> {
  await expandKeywords(page);
  await page
    .locator('[data-cy="audience-definition"] button:has(.lucide-upload)')
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor({ state: "visible", timeout: 15_000 });
  await page.locator("#getFile").setInputFiles(filePath);
  await dialog.getByRole("button", { name: "Submit" }).click();
}

/**
 * Toggles the Smart Definition switch in the Audience Definition header and
 * verifies the checkbox state flipped. The switch is a styled label wrapping an
 * sr-only checkbox, so we click the label (the input itself isn't clickable).
 * Returns the new checked state.
 */
export async function toggleSmartDefinition(page: Page): Promise<boolean> {
  const panel = page.locator('[data-cy="audience-definition"]');
  const checkbox = panel.getByRole("checkbox").first();
  const before = await checkbox.isChecked();
  await panel.locator("label:has(input[type=checkbox])").first().click();
  await expect(checkbox).toBeChecked({ checked: !before });
  return !before;
}

/**
 * Renames the audience via the inline conversation-name editor (auto-saved).
 * Returns once the field shows the new name.
 */
export async function renameAudience(
  page: Page,
  newName: string
): Promise<void> {
  // The conversation/audience name is the first textbox on the page.
  const nameBox = page.getByRole("textbox").first();
  await nameBox.click();
  await nameBox.fill(newName);
  await page.keyboard.press("Enter");
  await expect(nameBox).toHaveValue(newName);
}

/**
 * Opens the Top Topics chart's detail view and exercises the full set of detail
 * controls in one visit: Download CSV + PNG, filter the chart by clicking a bar
 * then Clear filters, show + sort the data table by Total, edit the chart title,
 * and Save (persists the sort + title). Returns to the grid. Assumes the
 * Insights tab is open.
 */
export async function editChartDetail(
  page: Page,
  newTitle = "e2e Custom Topics"
): Promise<void> {
  await page.getByRole("heading", { name: /^Top Topics for/ }).first().click();
  const save = page.getByRole("button", { name: "Save", exact: true });
  await save.waitFor({ state: "visible", timeout: 30_000 });

  // Download the chart as CSV and PNG.
  const downloadCsv = page.getByRole("button", { name: "Download CSV" });
  const [csv] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    downloadCsv.click(),
  ]);
  expect(csv.suggestedFilename()).toMatch(/\.csv$/);
  const [png] = await Promise.all([
    page.waitForEvent("download", { timeout: 30_000 }),
    page.getByRole("button", { name: "Download PNG" }).click(),
  ]);
  expect(png.suggestedFilename()).toMatch(/\.png$/);

  // Filter the chart by clicking a bar, then Clear filters. The bar set varies
  // with the audience data (drilling in can collapse to a single bar), so this
  // exercises the controls best-effort and asserts the chart still renders.
  const bars = page.locator("main svg button");
  if (await bars.count()) {
    await bars.first().click().catch(() => {});
    await page.waitForTimeout(800);
  }
  await page
    .getByRole("button", { name: /Clear filters/i })
    .click()
    .catch(() => {});
  await expect(page.locator("main svg button").first()).toBeVisible({
    timeout: 15_000,
  });

  // Show + sort the data table by the Total column.
  await page.getByRole("button", { name: /Show data/i }).click();
  await page
    .getByRole("columnheader", { name: /Total/i })
    .getByRole("button")
    .first()
    .click();

  // Edit the chart title (pencil button next to the heading → 2nd textbox).
  await page
    .getByRole("heading", { name: /^Top Topics for/ })
    .first()
    .locator('xpath=following-sibling::button[1]')
    .click();
  await page.getByRole("textbox").nth(1).fill(newTitle);
  await page.keyboard.press("Enter");

  // Save persists the sort + title.
  await expect(save).toBeEnabled();
  await save.click();
  await expect(save).toBeDisabled();
  await expect(
    page.getByRole("heading", { name: newTitle })
  ).toBeVisible({ timeout: 20_000 });

  await page.getByRole("button", { name: "Back to Insights" }).click();
}

/**
 * Switches the Data Source dropdown in the Audience Definition panel to a
 * different option and returns the chosen source's label. The org has multiple
 * sources; we pick the second option so it differs from the default.
 */
export async function selectDataSource(page: Page): Promise<string> {
  const combo = page
    .locator('[data-cy="audience-definition"]')
    .getByRole("combobox")
    .first();
  await combo.click();
  const option = page.getByRole("option").nth(1);
  const name = ((await option.textContent()) ?? "").trim();
  await option.click();
  return name;
}

/**
 * Clears all applied keywords via the "Clear All" action and its confirmation
 * dialog. The audience size re-estimates back toward its keyword-less value.
 */
export async function clearAllKeywords(page: Page): Promise<void> {
  await expandKeywords(page);
  await appliedKeywordsHeader(page)
    .getByRole("button", { name: "Clear All" })
    .first()
    .click();
  const dialog = page.getByRole("dialog", { name: "Clear all keywords" });
  await dialog.getByRole("button", { name: "Confirm" }).click();
}

/**
 * Opens the "Add to Taxonomy" modal, selects a taxonomy, and verifies the
 * folder selector, name field and submit are wired — then cancels WITHOUT
 * submitting (submitting would create a persistent node in the shared dev
 * taxonomy). Assumes a conversation is open.
 */
export async function verifyAddToTaxonomyModal(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Add to Taxonomy" }).click();
  const dialog = page.getByRole("dialog", { name: "Add to Taxonomy" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("combobox").first().click();
  await page.getByRole("option").first().click(); // pick a taxonomy
  await expect(
    dialog.getByPlaceholder("Enter audience name...")
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Add to Taxonomy" })
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
}

/**
 * Waits until the audience size differs from `from` (the value before a change),
 * then returns the new value. Use to assert the size reacted to a definition
 * change such as adding keywords.
 */
export async function waitForAudienceSizeChange(
  page: Page,
  from: string,
  timeout = 60_000
): Promise<string> {
  await expect(async () => {
    const now = await readAudienceSize(page);
    expect(now.length).toBeGreaterThan(0);
    expect(now).not.toBe(from);
  }).toPass({ timeout });
  return readAudienceSize(page);
}

/**
 * Goes to the Insights tab and returns a "signature" of the rendered insights
 * (the normalized text of the charts area). Comparing signatures across audience
 * definition stages proves the insights reacted. Waits for the Top Topics chart
 * to render first.
 */
export async function readInsightsSignature(page: Page): Promise<string> {
  await gotoTab(page, "Audience Insights");
  await page
    .getByRole("heading", { name: /^Top Topics for/ })
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(3_500); // let chart data settle
  const text = (await page.locator("main").innerText()) || "";
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Goes to the Insights tab and waits until the insights signature differs from
 * `from` (the signature captured before the latest definition change), then
 * returns the new signature. Polling absorbs chart re-render latency.
 */
export async function waitForInsightsChange(
  page: Page,
  from: string,
  timeout = 45_000
): Promise<string> {
  await gotoTab(page, "Audience Insights");
  await page
    .getByRole("heading", { name: /^Top Topics for/ })
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
  let signature = "";
  await expect(async () => {
    const text = (await page.locator("main").innerText()) || "";
    signature = text.replace(/\s+/g, " ").trim();
    expect(signature.length).toBeGreaterThan(0);
    expect(signature).not.toBe(from);
  }).toPass({ timeout });
  return signature;
}

/**
 * Customizes the insights on the Insights tab: adds a hidden chart (Age),
 * removes a visible one (Top Domain) via the Edit Insights popover, then opens a
 * chart's detail view, changes its metric and Saves. Visibility auto-saves; the
 * metric change uses the detail view's explicit Save button. Assumes the
 * Insights tab is already open.
 */
export async function customizeInsights(page: Page): Promise<void> {
  // The Edit Insights popover is anchored to the toolbar; wait for the grid to
  // finish loading so the popover doesn't shift while we interact with it.
  await page
    .getByRole("heading", { name: /^Top Topics for/ })
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(3_000);

  // Add a hidden chart (Age) and remove a visible one (Top Domain).
  await page.getByRole("button", { name: /Edit Insights/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Age", { exact: true }).click();
  await dialog.getByText("Top Domain", { exact: true }).click();
  const applyBtn = dialog.getByRole("button", { name: "Apply" });
  await applyBtn.scrollIntoViewIfNeeded().catch(() => {});
  try {
    await applyBtn.click({ timeout: 5_000 });
  } catch {
    // The popover can be taller than the (maximized) window, putting its footer
    // off-screen with no way to scroll to it. Briefly shrink the page so it fits.
    await page.evaluate(() => (document.documentElement.style.zoom = "0.6"));
    await page.waitForTimeout(300);
    await applyBtn.click();
    await page.evaluate(() => (document.documentElement.style.zoom = ""));
  }

  // Applying triggers a dashboard reload — the added chart appears, the removed
  // one goes away, and the remaining charts re-fetch their data. Wait for the
  // grid to fully settle before drilling into a chart, so we don't interact with
  // a re-rendering dashboard. (These waits run in headless too, unlike dwell.)
  await expect(page.getByRole("heading", { name: /Age for/ })).toBeVisible({
    timeout: 30_000,
  });
  await expect(
    page.getByRole("heading", { name: /Top Domains? for/ })
  ).toHaveCount(0);
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(2_500); // let the reloaded charts re-render
  await dwell(page); // watch the reloaded grid (chart added + removed)

  // Change a chart's metric and Save (explicit Save button in the detail view).
  await page.getByRole("heading", { name: /^Top Topics for/ }).first().click();
  const save = page.getByRole("button", { name: "Save", exact: true });
  await expect(save).toBeDisabled();
  await page.getByRole("combobox").first().click();
  await page.getByRole("option", { name: "Show percentage" }).click();
  await expect(save).toBeEnabled();
  await dwell(page); // metric changed, Save now enabled
  await save.click();
  await expect(save).toBeDisabled(); // disabled again once saved
  await dwell(page); // saved

  await page.getByRole("button", { name: "Back to Insights" }).click();
  await page
    .getByRole("heading", { name: /^Top Topics for/ })
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
  await dwell(page); // back on the grid
}

/**
 * From the Insights grid: opens a chart's detail view, toggles "Show data" and
 * verifies the data table (Total / Index / Percentage) renders, then returns to
 * the grid. Assumes the Insights tab is open.
 */
export async function viewChartDataTable(page: Page): Promise<void> {
  await page.getByRole("heading", { name: /^Top Topics for/ }).first().click();
  await page
    .getByRole("button", { name: "Back to Insights" })
    .waitFor({ state: "visible", timeout: 30_000 });
  await page.getByRole("button", { name: /Show data/i }).click();
  await expect(page.getByRole("table")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Total", { exact: false }).first()).toBeVisible();
  await page.getByRole("button", { name: "Back to Insights" }).click();
  await page
    .getByRole("heading", { name: /^Top Topics for/ })
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
}

/**
 * Adds a country to the audience's Country filter (Audience Definition panel) and
 * applies it. Changing the targeting filter re-estimates the size. Call before
 * defining keywords so the Apply control is unambiguous.
 */
export async function addCountryFilter(
  page: Page,
  country = "Canada"
): Promise<void> {
  await page.getByRole("button", { name: /Country:/ }).click();
  await page.getByText(country, { exact: true }).first().click();
  await page.getByRole("button", { name: "Apply", exact: true }).click();
}

/**
 * Fills a value into the delivery form's "Enter Custom Fields" popover (the last
 * field — Campaign Details) and closes it. Values apply on input (no Apply
 * button). Assumes the Audience Delivery tab is open.
 */
export async function fillDeliveryCustomField(
  page: Page,
  value: string
): Promise<void> {
  await page.getByRole("button", { name: /Custom Fields/ }).click();
  const field = page.getByPlaceholder("Enter value...").last();
  await field.fill(value);
  await expect(field).toHaveValue(value);
  await page.keyboard.press("Escape"); // close popover; the value persists
}

/**
 * Triggers the insights "Export to PPTX" and returns the downloaded filename.
 * Assumes the Audience Insights tab is open with charts rendered.
 */
export async function exportInsightsToPptx(page: Page): Promise<string> {
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 90_000 }),
    page.getByRole("button", { name: /Export to PPTX/ }).click(),
  ]);
  return download.suggestedFilename();
}

/**
 * Adds the first available Lookalike Model via the "Add Models" popover and
 * applies it. Verifies a model is now applied.
 */
export async function applyFirstModel(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Add Models" }).click();
  const popover = page.locator("[data-radix-popper-content-wrapper]");
  await selectFirstOptionUntilApplyEnables(page, popover);
  await popover.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page.getByText("No Applied Model yet")).toHaveCount(0);
}

/**
 * Picks list items in a pick-list (popover or dialog) until its "Apply" button
 * enables. The big model / purchase-data lists render asynchronously, and the
 * first label can be a non-selecting element, so this clicks the first few
 * labels until a selection actually registers.
 */
async function selectFirstOptionUntilApplyEnables(
  page: Page,
  container: import("@playwright/test").Locator
): Promise<void> {
  const labels = container.locator("label");
  await labels.first().waitFor({ state: "visible", timeout: 15_000 });
  const apply = container.getByRole("button", { name: "Apply", exact: true });
  for (let i = 0; i < 4; i++) {
    await labels.nth(i).click().catch(() => {});
    try {
      await expect(apply).toBeEnabled({ timeout: 4_000 });
      return;
    } catch {
      // first label may not have toggled a selection — try the next one
    }
  }
  await expect(apply).toBeEnabled();
}

/**
 * Adds the first available Purchase Based Data item via its "Add" dialog and
 * applies it. Verifies purchase-based data is now applied.
 */
export async function applyFirstPurchaseData(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Add", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor({ state: "visible", timeout: 30_000 });
  await selectFirstOptionUntilApplyEnables(page, dialog);
  await dialog.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(
    page.getByText("No Applied Purchase Based Data yet")
  ).toHaveCount(0);
}

/** Saves an existing (non-draft) delivery and waits for the success toast. */
export async function saveDelivery(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Save" }).click();
  await expect(
    page
      .getByText("Your audience change has been submitted successfully")
      .first()
  ).toBeVisible({ timeout: 20_000 });
}

/** Selects a destination in the Destinations react-select. */
export async function selectDestination(
  page: Page,
  destination = TEST_DESTINATION
): Promise<void> {
  await page.getByRole("combobox", { name: /Destinations/ }).click();
  await page.getByRole("option", { name: destination, exact: true }).click();
  await expect(
    page.getByRole("button", { name: `Remove ${destination}` })
  ).toBeVisible();
}

/**
 * Archives the currently open audience. This is the cleanup path once a delivery
 * has been configured — the Delete button is disabled in that state ("Cannot
 * delete conversation while delivery is configured.").
 */
export async function archiveCurrentAudience(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Archive" }).click();
  // Once archived, the audience is no longer "approved", so Archive disappears.
  await expect(
    page.getByRole("button", { name: "Archive" })
  ).toBeHidden({ timeout: 20_000 });
}

/**
 * Deletes the currently open audience via the navbar Delete button and its
 * confirmation dialog. Only works before a delivery is configured (otherwise the
 * Delete button is disabled — use {@link archiveCurrentAudience} instead).
 */
export async function deleteCurrentAudience(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Delete" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Delete Audience" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Confirm" }).click();
  // The conversation view goes away after a successful delete.
  await expect(dialog).toBeHidden({ timeout: 20_000 });
}

// --- Insights visibility / persistence (demographics charts) -----------------

/** The endpoint that persists a conversation's insights (visibility + per-chart settings). */
const INSIGHTS_SAVE_URL = /\/conversations\/[^/]+\/insights$/;

/**
 * Runs `action` and waits for the resulting insights save to reach the backend.
 * Both the Edit Insights "Apply" and the chart-detail "Save" persist via a
 * **debounced** `PUT /conversations/:id/insights` (~2s after the change), so a
 * plain reload can race the request — callers that intend to reload must await
 * this first.
 */
export async function waitForInsightsSaved(
  page: Page,
  action: () => Promise<void>
): Promise<void> {
  await Promise.all([
    page.waitForResponse(
      (r) =>
        INSIGHTS_SAVE_URL.test(r.url()) && r.request().method() === "PUT",
      { timeout: 30_000 }
    ),
    action(),
  ]);
}

/** Opens the Edit Insights popover and returns its dialog locator. */
export async function openEditInsights(page: Page) {
  await page
    .getByRole("heading", { name: /^Top Topics for/ })
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.getByRole("button", { name: /Edit Insights/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Apply" }).waitFor({
    state: "visible",
    timeout: 15_000,
  });
  return dialog;
}

/** The checkbox <input> for a chart label inside the Edit Insights popover. */
function editInsightsCheckbox(
  dialog: ReturnType<Page["getByRole"]>,
  label: string
) {
  return dialog
    .locator("label", { has: dialog.page().getByText(label, { exact: true }) })
    .locator('input[type="checkbox"]');
}

/**
 * Clicks the popover's Apply and waits for the save. The popover footer can sit
 * below a maximized viewport's fold in watch mode, so this mirrors
 * `customizeInsights`' zoom fallback.
 */
async function applyEditInsights(
  page: Page,
  dialog: ReturnType<Page["getByRole"]>
): Promise<void> {
  const applyBtn = dialog.getByRole("button", { name: "Apply" });
  await applyBtn.scrollIntoViewIfNeeded().catch(() => {});
  await waitForInsightsSaved(page, async () => {
    try {
      await applyBtn.click({ timeout: 5_000 });
    } catch {
      await page.evaluate(() => (document.documentElement.style.zoom = "0.6"));
      await page.waitForTimeout(300);
      await applyBtn.click();
      await page.evaluate(() => (document.documentElement.style.zoom = ""));
    }
  });
}

/**
 * Reads the Edit Insights popover state: which chart labels are shown and which
 * are checked (visible). Closes the popover via Cancel without mutating anything.
 */
export async function readEditInsightsState(
  page: Page
): Promise<{ checked: Set<string>; shown: Set<string> }> {
  const dialog = await openEditInsights(page);
  const rows = dialog.locator('label:has(input[type="checkbox"])');
  const count = await rows.count();
  const checked = new Set<string>();
  const shown = new Set<string>();
  for (let i = 0; i < count; i++) {
    const row = rows.nth(i);
    const text = (await row.locator("span").first().innerText()).trim();
    if (!text) continue;
    shown.add(text);
    if (await row.locator('input[type="checkbox"]').isChecked()) {
      checked.add(text);
    }
  }
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  return { checked, shown };
}

/**
 * Sets a chart's visibility via the Edit Insights popover and persists it.
 * No-op (Cancel) when the chart is already in the desired state. Throws if the
 * chart isn't shown in the popover (e.g. its category is disabled for the org).
 * Returns true if a change was applied.
 */
export async function setChartVisibility(
  page: Page,
  label: string,
  visible: boolean
): Promise<boolean> {
  const dialog = await openEditInsights(page);
  const checkbox = editInsightsCheckbox(dialog, label);
  await checkbox.waitFor({ state: "attached", timeout: 10_000 });
  const isChecked = await checkbox.isChecked();
  if (isChecked === visible) {
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    return false;
  }
  await dialog.getByText(label, { exact: true }).click();
  await applyEditInsights(page, dialog);
  return true;
}

/** Reads the current org's `audience_insights` from a captured /organizations response. */
export function captureOrganizations(page: Page): { body?: AnyJson } {
  const state: { body?: AnyJson } = {};
  page.on("response", async (r) => {
    if (
      r.request().method() === "GET" &&
      /\/organizations\?/.test(r.url()) &&
      !state.body
    ) {
      try {
        state.body = (await r.json()) as AnyJson;
      } catch {
        // non-JSON / aborted — ignore, another response will populate it
      }
    }
  });
  return state;
}

// The /organizations response and JWT payload are read structurally; their full
// shapes aren't modeled here (the e2e suite is intentionally decoupled from src).
type AnyJson = Record<string, unknown> & { items?: OrgRecord[] };
type OrgRecord = {
  _id?: string;
  audience_insights?: {
    default_charts?: string[];
    online_behavior?: boolean;
    demographics?: boolean;
    geographics?: boolean;
  };
};

/**
 * The current organization id, decoded from the `apa_user_token` JWT cookie.
 * (Note: the `apa_token` cookie only carries an `org` slug — the org `_id` lives
 * in `apa_user_token.current_organization._id`.)
 */
export async function readCurrentOrgId(page: Page): Promise<string | undefined> {
  const cookies = await page.context().cookies();
  const token = cookies.find((c) => c.name === "apa_user_token")?.value;
  const payload = token?.split(".")[1];
  if (!payload) return undefined;
  try {
    const json = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return json?.current_organization?._id;
  } catch {
    return undefined;
  }
}

/**
 * Resolves the current org's insights defaults from a captured /organizations
 * response (matched against the JWT's current organization, falling back to the
 * sole org).
 */
export async function currentOrgInsightsDefaults(
  page: Page,
  capture: { body?: AnyJson }
): Promise<{ defaultCharts: string[]; flags: OrgRecord["audience_insights"] }> {
  const items = capture.body?.items ?? [];
  const orgId = await readCurrentOrgId(page);
  const org = items.find((o) => o._id === orgId) ?? items[0];
  return {
    defaultCharts: org?.audience_insights?.default_charts ?? [],
    flags: org?.audience_insights,
  };
}
