import { test as setup, expect } from "@playwright/test";

export const AUTH_FILE = "e2e/.auth/user.json";

/**
 * Logs in once via the email/password form (never SSO) and saves the
 * authenticated session to disk. Every other spec reuses this state, so the
 * login flow runs a single time per `playwright test` invocation.
 */
setup("authenticate", async ({ page }) => {
  // Generous budget: a cold local dev server compiles on the first request, so
  // the login page can take well over the default test timeout to render.
  setup.setTimeout(180_000);

  const email = process.env.E2E_EMAIL;
  const password = process.env.E2E_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "Missing credentials. Set E2E_EMAIL and E2E_PASSWORD (see .env.e2e.example)."
    );
  }

  await page.goto("/login");

  // The local dev server can be slow to compile/render on a cold start, so wait
  // for the form generously before interacting.
  const emailField = page.getByRole("textbox", { name: "Work Email" });
  await emailField.waitFor({ state: "visible", timeout: 90_000 });
  await emailField.fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await page.getByRole("button", { name: "Log In" }).click();

  // A successful login lands on /home.
  await page.waitForURL("**/home", { timeout: 45_000 });
  await expect(page).toHaveURL(/\/home/);

  await page.context().storageState({ path: AUTH_FILE });
});
