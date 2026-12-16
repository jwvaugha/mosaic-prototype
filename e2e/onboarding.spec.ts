import { expect, test } from "@playwright/test"

// First sign-in: splash → sign up → verify email → terms → default storage →
// empty dashboard with the welcome (Figma: Onboarding Flow 01–05).
test("a new account: sign up, verify, accept the terms, choose a default, then an empty dashboard", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto("./?dim=0#/welcome")
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Dashboard" })).toHaveCount(0)
  await page.screenshot({ path: "e2e/.shots/onboarding-splash.png" })
  await page.getByRole("button", { name: "Create an account" }).click()

  // Required fields.
  await page.getByRole("button", { name: "Create account" }).click()
  await expect(page.getByText("Enter your name.")).toBeVisible()
  await page.getByLabel("Full name").fill("Jordan Rivera")
  await page.getByLabel("Work email").fill("jrivera@agency.gov")
  await page.getByLabel("Affiliation").fill("Independent practitioner or researcher")
  await page.getByRole("combobox", { name: "Role" }).click()
  await page.getByRole("option", { name: "Practitioner" }).click()
  await page.screenshot({ path: "e2e/.shots/onboarding-sign-up.png" })
  await page.getByRole("button", { name: "Create account" }).click()

  await expect(page.getByText("jrivera@agency.gov")).toBeVisible()
  // Wrong email goes back to the form, still filled in.
  await page.getByRole("button", { name: "Change it" }).click()
  await expect(page.getByLabel("Full name")).toHaveValue("Jordan Rivera")
  await page.getByRole("button", { name: "Create account" }).click()
  await page.getByLabel("Code").fill("12a")
  await page.getByRole("button", { name: "Verify email" }).click()
  await expect(page.getByText("Enter the six digits from the email.")).toBeVisible()
  await page.getByLabel("Code").fill("123456")
  await page.getByRole("button", { name: "Verify email" }).click()

  // Terms can't be skipped, but you can sign out instead.
  await expect(page.getByRole("button", { name: "Accept and continue" })).toBeDisabled()
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible()
  await page.getByRole("checkbox").click()
  await page.getByRole("button", { name: "Accept and continue" }).click()

  // DPAA-safe is preselected.
  await expect(page.getByRole("radio", { name: /DPAA-safe/ })).toBeChecked()
  await page.screenshot({ path: "e2e/.shots/onboarding-storage.png" })
  await page.getByRole("radio", { name: /Keep my case history/ }).click()
  await page.getByRole("button", { name: "Continue" }).click()

  // Empty dashboard with the welcome.
  await expect(page.getByRole("alertdialog", { name: "Welcome to MOSAIC" })).toBeVisible()
  await page.waitForTimeout(300)
  await page.screenshot({ path: "e2e/.shots/onboarding-welcome.png" })
  await page.getByRole("button", { name: "Skip the tour" }).click()
  await expect(page.getByText("No cases yet")).toBeVisible()

  // The chosen default carries into New case.
  await page.getByRole("button", { name: "New case" }).click()
  await expect(page.getByText("Keep my case history on the server")).toBeVisible()
  await expect(page.getByText("Your default")).toBeVisible()

  // Sign out goes back to the splash.
  await page.getByRole("button", { name: "Profile" }).click()
  await expect(page.getByText("Signed in as Jordan Rivera")).toBeVisible()
  await page.getByRole("menuitem", { name: "Sign out" }).click()
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
})

test("a returning user signs in straight to their cases", async ({ page }) => {
  await page.goto("./#/welcome")
  await page.getByLabel("Work email").fill("jrivera@agency.gov")
  await page.getByRole("button", { name: "Continue with email" }).click()
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible()
  await expect(page.getByRole("alertdialog")).toHaveCount(0)
  await expect(page.getByRole("article", { name: "Case A-016" })).toBeVisible()
})
