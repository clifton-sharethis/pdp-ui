# pdp-ui e2e tests

End-to-end tests for the Predactiv Data Platform UI, built with
[`@playwright/test`](https://playwright.dev). They drive a real browser using the
email/password login. Coverage focuses on the **Audience Builder** feature, with
additional coverage of the **Models** modules (Contextual Similarity, Lookalike).

By default they run **this branch's code via a local dev server that Playwright
starts automatically**, pointed at the **live dev API**. This tests the code in
the repo (which may be ahead of what's deployed). Point `E2E_BASE_URL` at a
deployed host to test that instead (no local server is started then).

## Setup

1. Install browsers once (already installed if you ran `npx playwright install`):

   ```bash
   npx playwright install chromium
   ```

2. Create `.env.e2e` from the template and fill it in:

   ```bash
   cp .env.e2e.example .env.e2e
   ```

   ```
   E2E_BASE_URL=http://localhost:5179          # localhost => Playwright starts the dev server
   E2E_EMAIL=<email>
   E2E_PASSWORD=<password>
   VITE_API_URL=https://platform-api-dev.predactiv.com   # local build points at dev API
   VITE_SSO_URL=https://sso-dev.sharethis.com/v2
   ```

   `.env.e2e` is gitignored. Real environment variables override the file, so CI
   can inject any of these directly. The `VITE_*` values are loaded by the dev
   server via `npm run dev:e2e` (`vite --mode e2e`), so your prod-pointed `.env`
   is left untouched.

## Running

```bash
npm run e2e            # headless, isolated suite (what CI would run)
npm run e2e:watch      # human-watchable module demos (one window each)
npm run e2e:headed     # the isolated suite, headed (a window per test)
npm run e2e:ui         # Playwright's interactive UI mode (step through tests)
npm run e2e:report     # open the HTML report from the last run
```

### Watching a run (per-module demos)

`npm run e2e:watch` runs the **`demo` project** — the `*.demo.ts` tours, each a
single test that logs in and walks one **module** end-to-end in **one continuous
browser window**. Running it plays every demo (a window per module); target one
by filename:

```bash
npm run e2e:watch -- audience-builder        # the full Audience Builder tour
npm run e2e:watch -- contextual-similarity   # Models → Contextual Similarity
npm run e2e:watch -- lookalike-models        # Models → Lookalike Models
npm run e2e:watch -- home                    # Home landing page
npm run e2e:watch -- help                    # Help docs
npm run e2e:watch -- my-data                 # My Data / Datasets
npm run e2e:watch -- settings                # Settings (Account, Data Sources, …)
```

Each demo is made followable two ways:

- **slow-motion** — each click/type is padded (`E2E_SLOWMO`, default 900ms).
- **dwell pauses** — `dwell()` pauses on each key screen so you can read it
  (`E2E_DWELL`, default 2200ms). Both are no-ops in headless/CI runs.

```bash
E2E_DWELL=4000 npm run e2e:watch     # linger longer on each screen
E2E_SLOWMO=1500 npm run e2e:watch    # slower actions too
E2E_SLOWMO=0 E2E_DWELL=0 npm run e2e:watch   # headed but full speed
```

> Why separate demos? The real suite isolates every test in its own browser
> context (so tests can't leak state), which means a headed suite run opens a
> window **per test**. The `*.demo.ts` tours trade that isolation for one
> watchable session per module. They live alongside the granular specs that
> assert the same flows for fast, pinpoint CI failures.

`e2e:ui` is the other good way to explore — a time-travel timeline you can step
through and re-run individual tests.

Target a deployed environment instead of the local build (skips the dev server):

```bash
E2E_BASE_URL=https://platform-dev.predactiv.com npm run e2e    # deployed dev
```

> Note: deployed dev may be **behind** this branch. The keyword/size/insights
> coverage relies on current-branch UI, so run it against the local build.

## How it works

- **Local dev server:** when `E2E_BASE_URL` is a localhost URL, Playwright's
  `webServer` runs `npm run dev:e2e` (vite on port 5179, `--mode e2e`) and waits
  for it before testing. An already-running server on that port is reused.
- **`auth.setup.ts`** logs in once via the email/password form and saves the
  session to `e2e/.auth/user.json`. Every spec reuses that state (the `setup`
  project is a dependency of the `chromium` project), so login runs a single
  time per invocation.
- Tests run **serially** (`workers: 1`, no parallelism) because they create and
  mutate real records on a shared account.
- Clipboard permissions are granted (the Keywords "Paste" action reads the
  clipboard).
- On failure, traces / video / screenshots are retained under `test-results/`
  (open with `npx playwright show-trace <trace.zip>`).

## Coverage

| Spec | What it covers |
| --- | --- |
| `flag-guard.spec.ts` | The `disable_audience_builder` gate is OFF for the account — Create Audience entry point and `/deliveries` are reachable. |
| `deliveries-list.spec.ts` | The `/deliveries` list: rows, search, opening an audience, **Download CSV**, **pagination**, **sort order** (reorders rows), and **filter by Status / Tag / Creator** (chips). |
| `audience-rename.spec.ts` | Renaming an audience via the inline name editor persists across a tab navigation. |
| `tab-navigation.spec.ts` | A fresh audience navigates Targeting → Insights → Delivery; cleaned up via Delete. |
| `audience-filters.spec.ts` | Adding a country to the **Country filter** re-estimates the audience size. Cleaned up via Delete. |
| `audience-targeting.spec.ts` | The Audience Definition panel controls: the **Smart Definition** toggle flips, and the **Data Source** selector switches to another source. Cleaned up via Delete. |
| `keyword-upload.spec.ts` | Importing keywords from a **CSV file** (Keywords card → Upload) applies them and re-estimates the size. Cleaned up via Delete. |
| `audience-models.spec.ts` | Advanced targeting: apply a **Lookalike Model** and **Purchase Based Data**; each leaves its empty state. Cleaned up via Delete. |
| `audience-edit.spec.ts` | **Edit an existing audience**: submit one, reopen it from the Deliveries list, change a tag, **Save**, and confirm it persists across a reload. Cleaned up via Archive. |
| `audience-keywords.spec.ts` | Verifies the **size and insights react at each definition stage**: empty → define keywords (Paste) → select all **Similar suggested keywords** + Apply → **Clear All** keywords. Size re-estimates and Insights charts change at every stage (including shrinking back on clear). Cleaned up via Delete. |
| `audience-taxonomy.spec.ts` | The **Add to Taxonomy** modal is wired (select a taxonomy → folder/name/submit present). Cancels without submitting to avoid creating persistent shared-taxonomy nodes. |
| `lookalike-delivery.spec.ts` | One-time **Lookalike Model delivery** — gated by the `lookalike_model_deliveries` org flag; **auto-skips** when the section isn't rendered (it is off for this account). |
| `insights-editor.spec.ts` | The **Insights editor**: add/remove a chart (Edit Insights → Apply), and a full **chart detail** pass — change metric, show data table, **Download CSV + PNG**, **filter by bar + Clear**, **sort + rename + Save** — plus **Export to PPTX**. Cleaned up via Delete. |
| `insights-demographics.spec.ts` | **Demographics insights persistence**: (1) a new audience's visible charts equal the org's `audience_insights.default_charts` (read from the captured `/organizations` response + the JWT's current org), not the all-charts fallback — asserted via the Edit Insights popover's checked state; (2) a **demographic chart drill-down** metric change **Saves and survives a reload**; (3) an **Edit Insights** visibility toggle **survives a reload** (grid + popover agree). Auto-skips a chart whose category is disabled for the org. Cleaned up via Delete. |
| `audience-create.spec.ts` | Create an audience, fill **custom fields** + Name/Tags/Destination, **Submit**, verify the status leaves draft (Save + Archive appear), then **Archive** to clean up. |
| `contextual-similarity.spec.ts` | **Models → Contextual Similarity** (/contextual-similarity): list renders, search narrows it, open a model's detail, and the 3-step create wizard modal opens (cancelled — submitting starts real ML processing). |
| `lookalike-models.spec.ts` | **Models → Lookalike Models** (/lookalike-models): the Models + Audience Deliveries sections render, models-list pagination advances, and the create modal opens (cancelled — submitting starts model processing). |


### Watchable demos (`*.demo.ts`, run via `npm run e2e:watch`)

| Demo | What it tours |
| --- | --- |
| `audience-builder.demo.ts` | The **comprehensive single run** — every Audience Builder feature end-to-end in one session: deliveries list (search/sort/filter/**CSV**/**pagination**) → create → **country filter** → baseline insights → **keywords** → **similar suggestions** (size + insights change at each stage) → **insights editing** on real data (add/remove chart, metric, save) → **chart detail** (download/filter/sort/rename) → **Export to PPTX** → **remove a keyword** → delivery with **custom fields** → submit → **edit existing** → archive → 2nd audience (advanced): **rename** + **Smart Definition** + **Data Source** + **CSV keyword upload** + **Add to Taxonomy** + **model** + **purchase data**. |
| `contextual-similarity.demo.ts` | **Models → Contextual Similarity**: list → search → open a model → create wizard (cancelled). |
| `lookalike-models.demo.ts` | **Models → Lookalike Models**: models + deliveries lists → pagination → create modal (cancelled). |
| `home.demo.ts` | **Home**: welcome, Quick Actions + audience-type cards, recent activity (read-only). |
| `help.demo.ts` | **Help**: the Getting Started index → open a help article (read-only). |
| `my-data.demo.ts` | **My Data → Datasets**: list → search → open a dataset → the New Dataset page (not submitted). |
| `settings.demo.ts` | **Settings**: Account (edit → cancel), Data Sources, Destinations, API Keys (create modal → cancel), Organizations — read-only, nothing saved. |

## Conventions & gotchas

- Shared steps live in `helpers/audienceBuilder.ts`.
- The Tags/Destinations fields are `react-select`; type then wait for the option
  to render before committing (see `addTag`) — pressing Enter too early is a
  no-op.
- **Keywords:** the Keywords card is collapsed for a keyword-less audience, which
  hides its actions — `expandKeywords()` opens it first, then `addKeywordsViaPaste()`
  uses the clipboard Paste action. The audience size is read from the panel via
  `readAudienceSize()` (`AUDIENCE_SIZE_SELECTOR`).
- **Similar suggestions:** `applyAllSuggestedKeywords()` waits for the yellow
  suggestion badges (`button.bg-yellow-200`) to load, clicks each (there's no
  "select all"), expands "Show All" if present, then clicks the section's Apply.
- **Insights signature:** every audience stage (even empty) renders the same
  chart *headings*, so to prove insights changed we compare the normalized text
  of the insights area. `readInsightsSignature()` captures it; `waitForInsightsChange(from)`
  polls until it differs from the previous stage (absorbs chart re-render lag).
- **Insights editor (`customizeInsights`):** chart visibility is toggled via the
  "Edit Insights" popover (click chart-name labels — they're not `role=checkbox`)
  and **auto-saves**; the per-chart **metric** lives in the chart detail view
  (click a chart) and has an explicit **Save** button. A **tall viewport
  (1440×1300)** is configured so the Edit Insights popover's Apply button is on
  screen. After clicking Apply the **dashboard reloads** (charts re-fetch), so the
  helper waits for network idle + a settle delay before drilling into a chart.
- **Country filter (`addCountryFilter`):** click the `Country:` chip, click a
  country name, Apply. Do this *before* defining keywords so the popover's "Apply"
  is the only one on the page.
- **Insights persistence (`insights-demographics.spec.ts`):** both the Edit
  Insights "Apply" (`setChartVisibility`) and the chart-detail "Save" persist via
  a **debounced** `PUT /conversations/:id/insights` (~2s after the change), so a
  reload can race it — `waitForInsightsSaved` awaits that request before
  reloading. The **org's configured defaults** live on
  `audience_insights.default_charts`; the current org is identified from the
  **`apa_user_token`** JWT cookie (`current_organization._id`) — the `apa_token`
  cookie only carries an `org` slug, not the id. The Edit Insights checkboxes are
  read by exact label text (`readEditInsightsState`), since "Amex Card Ownership"
  is a substring of "Premium Amex Card Ownership".
- **Delivery custom fields (`fillDeliveryCustomField`):** the "Enter Custom
  Fields" popover has `Enter value...` inputs (no Apply button — values apply on
  input); the last one is Campaign Details.
- **Export PPTX / CSV (`exportInsightsToPptx`, `downloadDeliveriesCsv`):**
  clicking the button triggers a client-side download; capture it with
  Playwright's `download` event.
- **Sidebar "Audience Delivery" is ambiguous** inside a conversation (the tab
  link shares the name), so `gotoDeliveriesViaSidebar` targets `a[href="/deliveries"]`.
  Inside a conversation the sidebar is icon-collapsed, so `reopenAudienceFromDeliveries`
  navigates with `page.goto("/deliveries")` instead.
- **Models / Purchase data (`applyFirstModel`, `applyFirstPurchaseData`):** both
  open a big pick-list (models = a popover with a Search box; purchase data = a
  dialog with ~2.5k items). Helpers pick the **first** label and Apply, so they
  don't depend on specific dev data.
- **Toasts** can stack (submit + save) — match the success toast with `.first()`.
- **Smart Definition toggle** is a styled `<label>` wrapping an `sr-only` checkbox — click the label, not the (unclickable) input; read state via the checkbox's `isChecked()`.
- **Chart detail edit/sort**: the data table sorts via column-header buttons (Show data first); the chart **title** is the 2nd textbox (the 1st is the conversation-name editor), edited via the pencil next to the heading; both persist via the detail view's **Save**.
- **Deliveries filters** share one popover — `filterDeliveriesBy(section, value)` expands a section ("Status"/"Tags"/"Created By") and applies; chips read `Remove <value>`. Sorting uses `sortDeliveries(label)` ("Updated Recently/Earlier", "Name A–Z/Z–A").
- **Test-data accumulation:** tests that *submit* a delivery (audience-create, audience-edit, walkthrough) leave an **archived** audience that **cannot be removed via the UI** — Delete is disabled once a delivery is configured, there's no Archive on an already-archived audience, and the list has no row/bulk delete. So those records persist on dev (a large backlog slows `/deliveries` and is a source of flakiness). Draft audiences (no delivery) are deletable and are cleaned up by their specs. There is currently **no UI-based bulk cleanup** path; purging the archived backlog would need a backend/DataSphere action.
- **Keyword CSV upload** scopes the Upload icon to the panel (`[data-cy="audience-definition"] button:has(.lucide-upload)`) so it doesn't hit the chat's upload button; the modal's hidden `#getFile` input takes `setInputFiles`.
- **Delete vs Archive:** the navbar Delete button is disabled once a delivery is
  configured ("Cannot delete conversation while delivery is configured."), so the
  submit test cleans up with **Archive**. Use Delete only for audiences that were
  never delivered (e.g. the tab-navigation test).
- `LF - ip` is the safe internal dev test destination (dev is full of them).
- These tests are **not** wired into CI yet and are excluded from `tsc -b`
  (`tsconfig` only covers `src`) and from the `npm run build` gate.
